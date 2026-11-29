import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";
import { BUILD_VERSION, type Build } from "./build";

/**
 * Share-link encoding (see docs/adr/0002): JSON → raw DEFLATE → base64url.
 * The whole Build travels in the URL, including the price snapshot of every Move.
 */
export function encodeBuild(build: Build): string {
  const bytes = deflateSync(strToU8(JSON.stringify(build)), { level: 9 });
  return toBase64Url(bytes);
}

export function decodeBuild(code: string): Build | null {
  try {
    const json = strFromU8(inflateSync(fromBase64Url(code)));
    const parsed = JSON.parse(json) as Build;
    if (parsed?.v !== BUILD_VERSION || !parsed.clubId || !Array.isArray(parsed.moves)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(code: string): Uint8Array {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((code.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
