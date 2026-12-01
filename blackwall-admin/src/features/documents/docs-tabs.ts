import { fileNameOf } from "./nextcloud-link.ts"

export interface OpenDoc { path: string; name: string }

/** Open a document: add its tab unless it is already open (then just switch to it). */
export function withDoc(docs: readonly OpenDoc[], path: string): OpenDoc[] {
  return docs.some((d) => d.path === path) ? [...docs] : [...docs, { path, name: fileNameOf(path) }]
}

/** Close a tab. If it was the one showing, show its neighbour (the next tab, or the last one), or nothing if none is left. */
export function afterClose(docs: readonly OpenDoc[], active: string | null, path: string): { docs: OpenDoc[]; active: string | null } {
  const index = docs.findIndex((d) => d.path === path)
  const rest = docs.filter((d) => d.path !== path)
  return { docs: rest, active: active === path ? (rest[Math.min(index, rest.length - 1)]?.path ?? null) : active }
}

export interface RecentDoc { path: string; name: string; at: string }
export const MAX_RECENT = 15

/** Remember a document as just opened: it moves to the top, and the list keeps the newest few. */
export function withRecent(recent: readonly RecentDoc[], path: string, at: string): RecentDoc[] {
  return [{ path, name: fileNameOf(path), at }, ...recent.filter((r) => r.path !== path)].slice(0, MAX_RECENT)
}
