/**
 * Cached, throttled client for API-Football (v3).
 *
 * Every successful response is stored on disk under data/cache/api-football and is
 * never fetched again. The free plan allows 100 requests/day and ~10/minute, so the
 * client spaces requests and stops cleanly when the daily quota is exhausted, which
 * makes every script built on it resumable across days.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { EnvHttpProxyAgent, setGlobalDispatcher } from "undici";

// Local runs: read API_FOOTBALL_KEY from .env.local (gitignored), if present.
const ENV_FILE = path.join(process.cwd(), ".env.local");
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

// Cloud sessions route traffic through an HTTPS proxy that Node's fetch ignores by default.
if (process.env.HTTPS_PROXY || process.env.https_proxy) setGlobalDispatcher(new EnvHttpProxyAgent());

/**
 * The key is never committed. Locally it comes from API_FOOTBALL_KEY; in a Claude Code cloud
 * session the proxy injects the real key and replaces this placeholder.
 */
const API_KEY = process.env.API_FOOTBALL_KEY || "placeholder";

const BASE_URL = "https://v3.football.api-sports.io";
export const CACHE_DIR = path.join(process.cwd(), "data", "cache", "api-football");
const MIN_INTERVAL_MS = 7000;

export class QuotaExhaustedError extends Error {}

export interface ApiResponse<T> {
  get: string;
  parameters: Record<string, string>;
  errors: unknown;
  results: number;
  paging: { current: number; total: number };
  response: T;
}

type Params = Record<string, string | number>;

function cacheFile(endpoint: string, params: Params): string {
  const query = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const readable = query.replace(/[^a-zA-Z0-9=&-]/g, "_");
  const name =
    readable.length > 120
      ? `${readable.slice(0, 80)}__${createHash("sha1").update(query).digest("hex").slice(0, 12)}`
      : readable || "_";
  return path.join(CACHE_DIR, endpoint.replace(/\//g, "_"), `${name}.json`);
}

export function readCached<T>(endpoint: string, params: Params): ApiResponse<T> | null {
  const file = cacheFile(endpoint, params);
  return existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as ApiResponse<T>) : null;
}

let lastRequestAt = 0;
let requestsMade = 0;
let requestBudget = Number.POSITIVE_INFINITY;

export function setRequestBudget(n: number) {
  requestBudget = n;
}
export function getRequestsMade() {
  return requestsMade;
}

function hasErrors(errors: unknown): boolean {
  if (!errors) return false;
  if (Array.isArray(errors)) return errors.length > 0;
  return typeof errors === "object" && Object.keys(errors as object).length > 0;
}

async function rawGet<T>(endpoint: string, params: Params): Promise<ApiResponse<T>> {
  const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestAt = Date.now();
  const url = new URL(`${BASE_URL}/${endpoint}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { "x-apisports-key": API_KEY } });
  const remaining = res.headers.get("x-ratelimit-requests-remaining");
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  const body = (await res.json()) as ApiResponse<T>;
  if (remaining !== null) console.log(`  [api] ${endpoint} ${JSON.stringify(params)} (daily remaining: ${remaining})`);
  return body;
}

/** Live quota check; never cached. */
export async function getStatus(): Promise<{ current: number; limit_day: number }> {
  const body = await rawGet<{ requests: { current: number; limit_day: number } }>("status", {});
  return body.response.requests;
}

/** GET with on-disk cache. Throws QuotaExhaustedError when the daily limit or budget is hit. */
export async function cachedGet<T>(endpoint: string, params: Params): Promise<ApiResponse<T>> {
  const cached = readCached<T>(endpoint, params);
  if (cached) return cached;
  if (requestsMade >= requestBudget) throw new QuotaExhaustedError("Request budget for this run reached");
  requestsMade++;
  const body = await rawGet<T>(endpoint, params);
  if (hasErrors(body.errors)) {
    const text = JSON.stringify(body.errors);
    if (/limit|requests/i.test(text)) throw new QuotaExhaustedError(text);
    throw new Error(`API-Football error for ${endpoint} ${JSON.stringify(params)}: ${text}`);
  }
  const file = cacheFile(endpoint, params);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(body));
  return body;
}

/** Fetches every page of a paged endpoint. */
export async function cachedGetAllPages<T>(endpoint: string, params: Params): Promise<T[]> {
  const first = await cachedGet<T[]>(endpoint, { ...params, page: 1 });
  const out = [...first.response];
  for (let page = 2; page <= first.paging.total; page++) {
    const next = await cachedGet<T[]>(endpoint, { ...params, page });
    out.push(...next.response);
  }
  return out;
}
