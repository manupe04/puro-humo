import type { Build } from "@/domain/build";

/** Builds saved in this browser (no accounts in the MVP). */
export interface SavedBuild {
  id: string;
  name: string;
  clubName: string;
  savedAt: string;
  build: Build;
}

const KEY = "puro-humo:builds";

export function listSavedBuilds(): SavedBuild[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as SavedBuild[];
  } catch {
    return [];
  }
}

export function saveBuild(entry: SavedBuild): void {
  const all = listSavedBuilds().filter((b) => b.id !== entry.id);
  all.unshift(entry);
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {}
}

export function deleteSavedBuild(id: string): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(listSavedBuilds().filter((b) => b.id !== id)));
  } catch {}
}

export function getSavedBuild(id: string): SavedBuild | undefined {
  return listSavedBuilds().find((b) => b.id === id);
}
