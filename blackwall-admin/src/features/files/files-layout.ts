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
