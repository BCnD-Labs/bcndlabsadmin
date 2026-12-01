import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"
import { safeLocalStorage } from "@/stores/storage"
import { afterClose, withDoc, withRecent, type OpenDoc, type RecentDoc } from "./docs-tabs"

export type { OpenDoc, RecentDoc }

interface DocsState {
  /** Documents open in the Docs app, in the order they were opened. */
  docs: OpenDoc[]
  /** The document showing; null shows the start screen (New, Open, Recent). */
  active: string | null
  /** Documents opened lately, newest first, for the start screen. */
  recent: RecentDoc[]
  /** Documents switched to the quick viewer instead of the editor (this session only). */
  quick: string[]
  /** Goes up each time a document leaves the editor, so the quick viewer reloads the file with what was just saved. */
  saved: number
  /** Goes up each time something asks to see Docs, so the app shell can bring that window forward. */
  request: number
  open: (path: string) => void
  activate: (path: string | null) => void
  close: (path: string) => void
  forget: (path: string) => void
  setQuick: (path: string, on: boolean) => void
}

/** Which Nextcloud documents are open in the Docs app. They are remembered between launches (just the paths; the files stay in Nextcloud). */
export const useDocs = create<DocsState>()(
  persist(
    (set) => ({
      docs: [],
      active: null,
      recent: [],
      quick: [],
      saved: 0,
      request: 0,
      open: (path) => set((s) => ({ docs: withDoc(s.docs, path), active: path, recent: withRecent(s.recent, path, new Date().toISOString()), request: s.request + 1 })),
      activate: (path) => set({ active: path }),
      close: (path) => set((s) => ({ ...afterClose(s.docs, s.active, path), quick: s.quick.filter((p) => p !== path) })),
      forget: (path) => set((s) => ({ recent: s.recent.filter((r) => r.path !== path) })),
      setQuick: (path, on) => set((s) => on
        ? { quick: s.quick.includes(path) ? s.quick : [...s.quick, path], saved: s.saved + 1 }
        : { quick: s.quick.filter((p) => p !== path) }),
    }),
    { name: "blackwall-open-docs", storage: createJSONStorage(() => safeLocalStorage), partialize: (s) => ({ docs: s.docs, active: s.active, recent: s.recent }) },
  ),
)
