import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { safeLocalStorage } from "@/stores/storage"
import { toggleFavorite, type FilesSort, type FilesView } from "./files-layout"

interface FilesPrefs {
  view: FilesView
  sort: FilesSort
  preview: boolean
  favorites: string[]
  set: (patch: Partial<Pick<FilesPrefs, "view" | "sort" | "preview">>) => void
  toggleFavorite: (path: string) => void
  /** A favourite folder was renamed or moved: follow it. */
  moveFavorite: (from: string, to: string) => void
}

/** The Files window's layout on this Mac: list or grid, sort order, the preview pane, and favourite folders in the sidebar. */
export const useFilesPrefs = create<FilesPrefs>()(
  persist(
    (set) => ({
      view: "list",
      sort: { key: "name", descending: false },
      preview: true,
      favorites: [],
      set: (patch) => set(patch),
      toggleFavorite: (path) => set((s) => ({ favorites: toggleFavorite(s.favorites, path) })),
      moveFavorite: (from, to) => set((s) => ({ favorites: s.favorites.map((p) => (p === from ? to : p.startsWith(from + "/") ? to + p.slice(from.length) : p)) })),
    }),
    {
      name: "blackwall-files-layout",
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (s) => ({ view: s.view, sort: s.sort, preview: s.preview, favorites: s.favorites }),
      // A saved layout may be old or hand-edited: keep only values that still make sense.
      merge: (saved, current) => {
        const s = (saved && typeof saved === "object" ? saved : {}) as Partial<FilesPrefs>
        const keys = ["name", "modified", "size", "kind"]
        return {
          ...current,
          view: s.view === "grid" ? "grid" : "list",
          sort: s.sort && keys.includes(s.sort.key) ? { key: s.sort.key, descending: s.sort.descending === true } : current.sort,
          preview: s.preview !== false,
          favorites: Array.isArray(s.favorites) ? s.favorites.filter((p): p is string => typeof p === "string" && p.startsWith("/")).slice(0, 20) : [],
        }
      },
    },
  ),
)
