import type { StorageEntry } from "../../../shared/storage.ts"

/** How the Files window lists a folder. Kept per Mac (a layout choice), not in the shared workspace. */
export type FilesView = "list" | "grid"
export type SortKey = "name" | "modified" | "size" | "kind"
export interface FilesSort { key: SortKey; descending: boolean }

/** What a file is, in a word, for the Kind column and sorting by kind. */
export function kindOf(e: Pick<StorageEntry, "name" | "type">): string {
  if (e.type === "dir") return "Folder"
  const ext = /\.([a-z0-9]+)$/i.exec(e.name)?.[1]?.toLowerCase() ?? ""
  const kinds: Record<string, string> = {
    pdf: "PDF", docx: "Word", doc: "Word", odt: "Document", rtf: "Document", xlsx: "Excel", xls: "Excel", ods: "Spreadsheet", csv: "Spreadsheet",
    pptx: "PowerPoint", ppt: "PowerPoint", odp: "Presentation", md: "Text", txt: "Text", json: "Text",
    png: "Image", jpg: "Image", jpeg: "Image", gif: "Image", webp: "Image", heic: "Image", svg: "Image", avif: "Image",
    mp4: "Video", mov: "Video", webm: "Video", mp3: "Audio", m4a: "Audio", wav: "Audio", zip: "Archive",
  }
  return kinds[ext] ?? (ext ? ext.toUpperCase() : "File")
}

/** Folders always come first, as in Finder; within each group the chosen column decides, then the name. */
export function sortEntries<T extends Pick<StorageEntry, "name" | "type" | "size" | "modified">>(entries: readonly T[], sort: FilesSort): T[] {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" })
  const by: Record<SortKey, (a: T, b: T) => number> = {
    name: byName,
    modified: (a, b) => Date.parse(a.modified) - Date.parse(b.modified),
    size: (a, b) => a.size - b.size,
    kind: (a, b) => kindOf(a).localeCompare(kindOf(b)),
  }
  return [...entries].sort((a, b) => {
    if (a.type !== b.type) return a.type === "dir" ? -1 : 1
    const order = by[sort.key](a, b) * (sort.descending ? -1 : 1)
    return order || byName(a, b)
  })
}

/** Clicking a column header: a new column sorts its natural way (names A→Z, dates and sizes biggest first); the same column flips. */
export function nextSort(current: FilesSort, key: SortKey): FilesSort {
  if (current.key === key) return { key, descending: !current.descending }
  return { key, descending: key === "modified" || key === "size" }
}

/** Favourite folders: added once each, kept in the order added, at most 20. */
export function toggleFavorite(favorites: readonly string[], path: string): string[] {
  if (path === "/") return [...favorites]
  return favorites.includes(path) ? favorites.filter((p) => p !== path) : [...favorites, path].slice(-20)
}

/** What's selected, plus where a Shift range starts (anchor) and where the arrow keys move from (lead). */
export interface Selection { paths: string[]; anchor: string | null; lead: string | null }
export const noSelection: Selection = { paths: [], anchor: null, lead: null }

/** A click, Finder-style: ⌘ adds or removes one item, Shift selects everything from the anchor to here, a plain click selects just this. */
export function clickSelect(order: readonly string[], current: Selection, path: string, mods: { toggle?: boolean; range?: boolean }): Selection {
  if (mods.range && current.anchor && order.includes(current.anchor)) return { paths: between(order, current.anchor, path), anchor: current.anchor, lead: path }
  if (mods.toggle) {
    const paths = current.paths.includes(path) ? current.paths.filter((p) => p !== path) : [...current.paths, path]
    return { paths, anchor: path, lead: path }
  }
  return { paths: [path], anchor: path, lead: path }
}

/** The arrow keys: move one item (or one row in icon view) from the lead; with Shift, grow the range from the anchor. */
export function stepSelect(order: readonly string[], current: Selection, step: number, extend: boolean): Selection {
  if (!order.length) return current
  const at = current.lead ? order.indexOf(current.lead) : -1
  const next = order[at < 0 ? (step < 0 ? order.length - 1 : 0) : Math.min(Math.max(at + step, 0), order.length - 1)]
  if (extend && current.anchor && order.includes(current.anchor)) return { paths: between(order, current.anchor, next), anchor: current.anchor, lead: next }
  return { paths: [next], anchor: next, lead: next }
}

function between(order: readonly string[], a: string, b: string): string[] {
  const [from, to] = [order.indexOf(a), order.indexOf(b)].sort((x, y) => x - y)
  return order.slice(from, to + 1)
}

/** Whether moving `path` into the folder `target` makes sense: not where it already is, and never a folder into itself. */
export function canMoveInto(path: string, target: string): boolean {
  const parent = path.slice(0, path.lastIndexOf("/")) || "/"
  return parent !== target && target !== path && !target.startsWith(path + "/")
}
