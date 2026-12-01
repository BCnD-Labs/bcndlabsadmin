import { format, formatDistanceToNow } from "date-fns"
import { ChevronRight, Folder, FolderUp, Search } from "lucide-react"
import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { formatSize, parentOf, storage, type StorageEntry } from "@/features/mikoshi/storage-api"
import { cn } from "@/lib/utils"
import { opensInDocs } from "./document-kind"
import { FileThumb } from "./file-thumb"

type Mode = "search" | "browse"

/**
 * Docs' own way into your files: search every folder by name (with nothing typed, the documents changed most recently),
 * or browse folder by folder. Each document shows its first page as Nextcloud draws it, and the selected one shows large beside the list.
 */
export function DocsFind({ onPick, onClose }: { onPick: (path: string) => void; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("search")
  const [typed, setTyped] = useState("")
  const [found, setFound] = useState<{ query: string; entries: StorageEntry[] } | null>(null)
  const [dir, setDir] = useState("/")
  const [listing, setListing] = useState<{ dir: string; entries: StorageEntry[] } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (mode !== "search") return
    let alive = true
    const query = typed.trim()
    // Wait for a pause in typing before asking Nextcloud.
    const timer = setTimeout(() => storage.search(query, true).then((r) => { if (alive) { setFound({ query, entries: r.entries }); setError(null) } }).catch((e) => alive && setError((e as Error).message)), query ? 250 : 0)
    return () => { alive = false; clearTimeout(timer) }
  }, [mode, typed])
  useEffect(() => {
    if (mode !== "browse") return
    let alive = true
    storage.list(dir).then((l) => { if (alive) { setListing({ dir, entries: l.entries }); setError(null) } }).catch((e) => alive && setError((e as Error).message))
    return () => { alive = false }
  }, [mode, dir])

  const items = mode === "search" ? found?.entries ?? null
    : listing?.dir === dir ? listing.entries.filter((e) => e.type === "dir" || opensInDocs(e.name)) : null
  const current = items?.find((e) => e.path === selected) ?? null
  const choose = (e: StorageEntry) => (e.type === "dir" ? (setDir(e.path), setSelected(null)) : onPick(e.path))
  const keys = (event: KeyboardEvent) => {
    if (!items?.length) return
    const at = items.findIndex((e) => e.path === selected)
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault()
      const next = items[Math.min(Math.max(at + (event.key === "ArrowDown" ? 1 : -1), 0), items.length - 1)]
      setSelected(next.path)
      list.current?.querySelector(`[data-path="${CSS.escape(next.path)}"]`)?.scrollIntoView({ block: "nearest" })
    } else if (event.key === "Enter" && (current ?? (mode === "search" ? items[0] : null))) {
      event.preventDefault()
      choose(current ?? items[0])
    } else if (event.key === "Backspace" && mode === "browse" && dir !== "/" && !(event.target instanceof HTMLInputElement)) setDir(parentOf(dir))
  }
  const heading = mode === "browse" ? dir : found?.query ? `Documents named “${found.query}”` : "Changed most recently"

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[min(42rem,85dvh)] flex-col gap-3 sm:max-w-5xl" onKeyDown={keys}>
        <DialogTitle>Open a document</DialogTitle>
        <DialogDescription className="sr-only">Search or browse your Nextcloud for a document to open in Docs.</DialogDescription>
        <div className="flex items-center gap-2">
          <label className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-md border border-rim bg-well px-3 focus-within:border-line">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <input autoFocus value={typed} maxLength={200} aria-label="Search documents by name" placeholder="Search every folder by name"
              onChange={(e) => { setTyped(e.target.value); setMode("search"); setSelected(null) }} className="h-full min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-faint" />
          </label>
          <div role="group" aria-label="Find by" className="flex shrink-0 rounded-[6px] border border-line-soft p-0.5 text-xs">
            {(["search", "browse"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => { setMode(m); setSelected(null) }} className={cn("rounded-[4px] px-2.5 py-1", mode === m ? "bg-selected text-ink" : "text-muted-foreground hover:text-ink")}>{m === "search" ? "Search" : "Folders"}</button>
            ))}
          </div>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_17rem] gap-3">
          <div className="flex min-h-0 flex-col overflow-hidden rounded-md border border-line-soft">
            <div className="flex h-8 shrink-0 items-center gap-2 border-b border-line-soft px-3 text-xs text-muted-foreground">
              {mode === "browse" && dir !== "/" && <Button variant="quiet" size="icon-sm" aria-label="Up one folder" onClick={() => setDir(parentOf(dir))}><FolderUp /></Button>}
              <span className="truncate font-medium">{heading}</span>
            </div>
            <div ref={list} role="listbox" aria-label="Documents" className="min-h-0 flex-1 overflow-y-auto">
              {error ? <p role="alert" className="p-3 text-sm text-red-text">{error}</p>
                : !items ? <p className="p-3 text-sm text-muted-foreground">Looking…</p>
                : !items.length ? <p className="p-3 text-sm text-muted-foreground">{mode === "browse" ? "No documents or folders here." : "No documents match."}</p>
                : items.map((e) => (
                  <button key={e.path} type="button" role="option" aria-selected={e.path === selected} data-path={e.path} onClick={() => setSelected(e.path)} onDoubleClick={() => choose(e)}
                    className={cn("flex w-full items-center gap-3 border-b border-line-soft px-3 py-1.5 text-left last:border-b-0", e.path === selected ? "bg-selected" : "hover:bg-raised")}>
                    {e.type === "dir" ? <span className="grid h-9 w-12 shrink-0 place-items-center"><Folder className="size-5 text-muted-foreground" aria-hidden /></span>
                      : <FileThumb path={e.path} name={e.name} version={e.etag} size={96} className="h-9 w-12" />}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{e.name}</span>
                      {mode === "search" && <span className="block truncate text-xs text-muted-foreground">{parentOf(e.path)}</span>}
                    </span>
                    {e.type === "dir" ? <ChevronRight className="size-4 shrink-0 text-faint" aria-hidden /> : <span className="shrink-0 text-xs text-faint">{formatDistanceToNow(new Date(e.modified), { addSuffix: true })}</span>}
                  </button>
                ))}
            </div>
          </div>
          <aside aria-label="Selected document" className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-md border border-line-soft p-3">
            {current && current.type === "file" ? <>
              <FileThumb path={current.path} name={current.name} version={current.etag} size={512} className="aspect-[4/3] w-full bg-white" />
              <div className="min-w-0">
                <p className="break-words text-[13px] font-semibold text-ink">{current.name}</p>
                <p className="truncate text-xs text-muted-foreground" title={parentOf(current.path)}>{parentOf(current.path)}</p>
              </div>
              <dl className="grid gap-1 text-xs">
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Size</dt><dd className="text-ink">{current.size ? formatSize(current.size) : "—"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Changed</dt><dd className="text-ink">{format(new Date(current.modified), "MMM d, yyyy h:mm a")}</dd></div>
              </dl>
              <Button onClick={() => onPick(current.path)}>Open</Button>
            </> : <p className="m-auto text-center text-xs text-muted-foreground">{current ? "Double-click a folder to open it." : "Select a document to see its first page. Double-click or press Return to open it."}</p>}
          </aside>
        </div>
      </DialogContent>
    </Dialog>
  )
}
