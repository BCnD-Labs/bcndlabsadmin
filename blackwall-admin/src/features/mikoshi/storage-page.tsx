import { ArrowUpRight, ChevronRight, Clock, Download, Eye, FileText, Folder, FolderInput, FolderPlus, HardDrive, ImageIcon, LayoutGrid, List, Minimize2, PanelRight, Pencil, RotateCw, Search, Star, Trash2, Upload } from "lucide-react"
import { useCallback, useEffect, useRef, useState, type DragEvent, type KeyboardEvent } from "react"
import { Link, useSearchParams } from "react-router-dom"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { EmptyState } from "@/components/common/empty-state"
import { useDocs } from "@/features/documents/docs-store"
import { ShrinkDialog, type ShrinkChoice } from "@/features/documents/shrink-dialog"
import { isShrinkable, savedLabel, shrinkOffice } from "@/features/documents/shrink-office"
import { documentKind, opensInDocs } from "@/features/documents/document-kind"
import { EntryIcon } from "@/features/files/entry-icon"
import { sortEntries, nextSort } from "@/features/files/files-layout"
import { FilesPreview } from "@/features/files/files-preview"
import { FilesSidebar, type Place } from "@/features/files/files-sidebar"
import { useFilesPrefs } from "@/features/files/files-store"
import { FilesGrid, FilesList } from "@/features/files/files-views"
import { QuickLook } from "@/features/files/quick-look"
import { PageHeader } from "@/components/common/page-header"
import { Panel } from "@/components/common/panel"
import { GridItem, WorkspaceGrid } from "@/components/common/workspace-grid"
import { assetsHref } from "@/lib/routes"
import { usePrefs } from "@/stores/prefs"
import { cn } from "@/lib/utils"
import { useUi } from "@/stores/ui"
import { downloadFile, fetchFile, isImage, isOffice, isTextFile, joinPath, parentOf, storage, uploadFile, type FolderListing, type StorageEntry, type StorageInfo } from "./storage-api"

/** "/Documents/School" as clickable segments, root first. */
function Crumbs({ path, onGo }: { path: string; onGo: (p: string) => void }) {
  const parts = path.split("/").filter(Boolean)
  return (
    <nav aria-label="Folder" className="flex min-w-0 items-center gap-0.5 text-[13px]">
      <button type="button" onClick={() => onGo("/")} className={cn("shrink-0 rounded px-1.5 py-0.5 hover:bg-raised", parts.length ? "text-muted-foreground hover:text-ink" : "font-semibold text-ink")}>Files</button>
      {parts.map((p, i) => {
        const to = "/" + parts.slice(0, i + 1).join("/")
        const last = i === parts.length - 1
        return (
          <span key={to} className="flex min-w-0 items-center gap-0.5">
            <ChevronRight className="size-3.5 shrink-0 text-faint" aria-hidden />
            <button type="button" onClick={() => onGo(to)} aria-current={last ? "page" : undefined} className={cn("truncate rounded px-1.5 py-0.5 hover:bg-raised", last ? "font-semibold text-ink" : "text-muted-foreground hover:text-ink")}>{p}</button>
          </span>
        )
      })}
    </nav>
  )
}

type Ask = { kind: "rename" | "folder" | "newfile"; entry?: StorageEntry } | { kind: "move"; entry: StorageEntry } | { kind: "delete"; entry: StorageEntry } | null

/** One-field dialog: rename, new folder, new text file. */
function NameDialog({ ask, dir, onClose, onDone }: { ask: Extract<NonNullable<Ask>, { kind: "rename" | "folder" | "newfile" }>; dir: string; onClose: () => void; onDone: (selectPath?: string) => void }) {
  const [name, setName] = useState(ask.kind === "rename" ? ask.entry!.name : ask.kind === "newfile" ? "untitled.md" : "")
  const [busy, setBusy] = useState(false)
  const bad = !name.trim() || /[/\\]/.test(name) || name === "." || name === ".."
  const title = ask.kind === "rename" ? `Rename ${ask.entry!.name}` : ask.kind === "folder" ? "New folder" : "New text file"
  const submit = async () => {
    if (bad) return
    setBusy(true)
    try {
      const target = joinPath(ask.kind === "rename" ? parentOf(ask.entry!.path) : dir, name.trim())
      if (ask.kind === "rename") await storage.move(ask.entry!.path, target)
      else if (ask.kind === "folder") await storage.mkdir(target)
      else await storage.writeText(target, "", { create: true })
      toast.success(ask.kind === "rename" ? "Renamed" : ask.kind === "folder" ? "Folder created" : "File created")
      onDone(target)
    } catch (e) {
      toast.error((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription className="sr-only">Enter a name.</DialogDescription>
        <form onSubmit={(e) => (e.preventDefault(), void submit())} className="grid gap-3">
          <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Name" onFocus={(e) => { const dot = e.target.value.lastIndexOf("."); e.target.setSelectionRange(0, ask.kind !== "folder" && dot > 0 ? dot : e.target.value.length) }} />
          {/[/\\]/.test(name) && <p className="text-xs text-red-text">Names can't contain / or \.</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="quiet" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={bad || busy}>{ask.kind === "rename" ? "Rename" : "Create"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Pick a destination folder by browsing, then move there. */
function MoveDialog({ entry, onClose, onDone }: { entry: StorageEntry; onClose: () => void; onDone: () => void }) {
  const [dir, setDir] = useState(parentOf(entry.path))
  const [folders, setFolders] = useState<StorageEntry[] | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    let live = true
    setFolders(null)
    storage.list(dir).then((l) => live && setFolders(l.entries.filter((e) => e.type === "dir" && e.path !== entry.path))).catch((e) => live && (toast.error((e as Error).message), setFolders([])))
    return () => {
      live = false
    }
  }, [dir, entry.path])
  const same = dir === parentOf(entry.path)
  const move = async () => {
    setBusy(true)
    try {
      await storage.move(entry.path, joinPath(dir, entry.name))
      toast.success(`Moved to ${dir === "/" ? "Files" : dir.split("/").at(-1)}`)
      onDone()
    } catch (e) {
      toast.error((e as Error).message)
      setBusy(false)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogTitle>Move {entry.name}</DialogTitle>
        <DialogDescription className="sr-only">Choose a folder.</DialogDescription>
        <div className="rounded-lg bg-well px-2 py-1.5"><Crumbs path={dir} onGo={setDir} /></div>
        <ul className="max-h-64 overflow-y-auto rounded-lg bg-raised" aria-label="Folders">
          {folders === null ? <li className="px-3 py-3 text-xs text-muted-foreground">Loading…</li> : folders.length ? folders.map((f) => (
            <li key={f.path}>
              <button type="button" onClick={() => setDir(f.path)} className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-[13px] hover:bg-selected">
                <EntryIcon entry={f} /> <span className="min-w-0 flex-1 truncate">{f.name}</span> <ChevronRight className="size-3.5 text-faint" aria-hidden />
              </button>
            </li>
          )) : <li className="px-3 py-3 text-xs text-muted-foreground">No folders here.</li>}
        </ul>
        <div className="flex justify-end gap-2">
          <Button variant="quiet" onClick={onClose}>Cancel</Button>
          <Button onClick={() => void move()} disabled={same || busy}>{same ? "Already here" : "Move here"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Text editor (2 MB max). Saving checks the file hasn't changed in Nextcloud since it was opened. */
function TextEditor({ entry, onClose, onSaved }: { entry: StorageEntry; onClose: () => void; onSaved: () => void }) {
  const [doc, setDoc] = useState<{ text: string; etag: string } | null>(null)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    storage.readText(entry.path).then((d) => (setDoc(d), setText(d.text))).catch((e) => setError((e as Error).message))
  }, [entry.path])
  const dirty = !!doc && text !== doc.text
  const save = async () => {
    if (!doc) return
    setBusy(true)
    try {
      const r = await storage.writeText(entry.path, text, { etag: doc.etag })
      setDoc({ text, etag: r.etag })
      toast.success(`Saved ${entry.name}`)
      onSaved()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog open onOpenChange={(o) => !o && (!dirty || confirm("Discard unsaved changes?")) && onClose()}>
      <DialogContent className="flex h-[min(80dvh,760px)] flex-col gap-3 sm:max-w-3xl">
        <DialogTitle className="flex items-center gap-2 pr-8"><EntryIcon entry={entry} /> <span className="truncate">{entry.name}</span>{dirty && <span className="text-xs font-normal text-amber">· unsaved</span>}</DialogTitle>
        <DialogDescription className="truncate font-mono text-[11px]">{entry.path}</DialogDescription>
        {error ? <p className="text-sm text-red-text">{error}</p> : !doc ? <p className="text-sm text-muted-foreground">Loading…</p> : (
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); void save() } }}
            spellCheck={false}
            aria-label={`Contents of ${entry.name}`}
            className="min-h-0 flex-1 resize-none rounded-lg bg-well p-3 font-mono text-[13px] leading-relaxed text-ink outline-none"
          />
        )}
        <div className="flex items-center justify-end gap-2">
          <span className="mr-auto text-[11px] text-faint">⌘/Ctrl + S saves</span>
          <Button variant="quiet" onClick={onClose}>Close</Button>
          <Button onClick={() => void save()} disabled={!dirty || busy}>Save</Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

/** Files: your Nextcloud as a Finder-style file manager. Office files and PDFs open in Docs; Space shows any file large (Quick Look). */
export function FilesPage() {
  const [params, setParams] = useSearchParams()
  const dir = params.get("path") || "/"
  const place: Place = params.get("place") === "recent" ? { kind: "recent" } : { kind: "folder", path: dir }
  const recentPlace = place.kind === "recent"
  const go = useCallback((p: string) => setParams(p === "/" ? {} : { path: p }), [setParams])
  const goPlace = (p: Place) => (p.kind === "recent" ? setParams({ place: "recent" }) : go(p.path))
  const assetsFolder = usePrefs((s) => s.assetsFolder)
  const inAssets = !recentPlace && (dir === assetsFolder || dir.startsWith(`${assetsFolder}/`))
  const { view, sort, preview: showPreview, set: setLayout, favorites, toggleFavorite } = useFilesPrefs()
  const [info, setInfo] = useState<StorageInfo | null>(null)
  const [listing, setListing] = useState<FolderListing | null>(null)
  const [recent, setRecent] = useState<StorageEntry[] | null>(null)
  const [quota, setQuota] = useState<{ used: number; free: number } | undefined>()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [filter, setFilter] = useState("")
  const [selected, setSelected] = useState<string | null>(null)
  const [looking, setLooking] = useState(false)
  const [ask, setAsk] = useState<Ask>(null)
  const [editing, setEditing] = useState<StorageEntry | null>(null)
  const [uploads, setUploads] = useState<{ name: string; progress: number; note?: string }[]>([])
  const [shrinkAsk, setShrinkAsk] = useState<{ files: File[]; resolve: (choice: ShrinkChoice) => void } | null>(null)
  const [dragOver, setDragOver] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const body = useRef<HTMLDivElement>(null)

  useEffect(() => {
    storage.info().then(setInfo).catch((e) => setInfo({ connected: false, message: (e as Error).message }))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      if (recentPlace) setRecent((await storage.search("", false)).entries)
      else {
        const next = await storage.list(dir)
        setListing(next)
        if (next.quota) setQuota(next.quota)
      }
      setError(null)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }, [dir, recentPlace])
  useEffect(() => {
    if (info?.connected) void load()
  }, [info?.connected, load])
  useEffect(() => {
    setSelected(null)
    setFilter("")
  }, [dir, recentPlace])
  // The whole Nextcloud's usage is only reported for the top folder; ask for it once so the sidebar can show it.
  useEffect(() => {
    if (info?.connected && !quota) storage.list("/").then((l) => l.quota && setQuota(l.quota)).catch(() => undefined)
  }, [info?.connected, quota])

  const upload = async (files: FileList | File[]) => {
    const list = [...files]
    if (!list.length) return
    const existing = new Set(listing?.entries.map((e) => e.name))
    const clash = list.filter((f) => existing.has(f.name)).map((f) => f.name)
    if (clash.length && !confirm(`Replace ${clash.length === 1 ? `“${clash[0]}”` : `${clash.length} files`} already in this folder?`)) return
    const big = list.filter((f) => isShrinkable(f.name, f.size))
    let choice: ShrinkChoice = "asis"
    if (big.length) {
      choice = await new Promise<ShrinkChoice>((resolve) => setShrinkAsk({ files: big, resolve }))
      if (choice === "cancel") return
    }
    setUploads(list.map((f) => ({ name: f.name, progress: 0 })))
    const note = (i: number, text?: string, progress = 0) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, note: text, progress } : x)))
    let ok = 0
    for (const [i, f] of list.entries()) {
      try {
        let body: Blob = f
        if (choice === "shrink" && isShrinkable(f.name, f.size)) {
          note(i, "Shrinking pictures…")
          const r = await shrinkOffice(f, { onProgress: (done, total) => note(i, `Shrinking pictures ${done} of ${total}`, total ? done / total : 0) })
          body = r.blob
          if (r.shrunk) toast.message(`${f.name}: ${savedLabel(r.before, r.after)}`)
          note(i, "Uploading…")
        }
        await uploadFile(joinPath(dir, f.name), body, (p) => setUploads((u) => u.map((x, j) => (j === i ? { ...x, progress: p } : x))))
        ok++
      } catch (e) {
        toast.error(`${f.name}: ${(e as Error).message}`)
      }
    }
    setUploads([])
    if (ok) toast.success(`Uploaded ${ok} ${ok === 1 ? "file" : "files"}`)
    void load()
  }

  /** Saves a smaller copy of a large Office file next to it. The original is left exactly as it is. */
  const shrinkCopy = async (e: StorageEntry) => {
    const copyName = e.name.replace(/(\.[^.]+)$/, " (smaller)$1")
    if (listing?.entries.some((x) => x.name === copyName) && !confirm(`Replace “${copyName}” already in this folder?`)) return
    const note = (text: string, progress = 0) => setUploads([{ name: copyName, progress, note: text }])
    try {
      note("Downloading…")
      const blob = await fetchFile(e.path)
      const r = await shrinkOffice(blob, { onProgress: (done, total) => note(`Shrinking pictures ${done} of ${total}`, total ? done / total : 0) })
      if (!r.shrunk) return void toast.message(`${e.name}: nothing to shrink. Its pictures are already small.`)
      note("Uploading…")
      await uploadFile(joinPath(parentOf(e.path), copyName), r.blob, (p) => setUploads([{ name: copyName, progress: p, note: "Uploading…" }]))
      toast.success(`${copyName}: ${savedLabel(r.before, r.after)}. The original is unchanged.`)
      void load()
    } catch (err) {
      toast.error((err as Error).message)
    } finally {
      setUploads([])
    }
  }

  const open = (e: StorageEntry) => {
    if (e.type === "dir") return go(e.path)
    if (isTextFile(e) && e.size <= 2 * 1024 * 1024) return setEditing(e)
    if (isImage(e)) return (setSelected(e.path), setLooking(true))
    if (opensInDocs(e.name)) return useDocs.getState().open(e.path)
    if (isOffice(e) && info?.url && e.fileId) return void window.open(`${info.url}/f/${e.fileId}`, "_blank", "noreferrer")
    void downloadFile(e).catch((err) => toast.error((err as Error).message))
  }
  const remove = async (e: StorageEntry) => {
    try {
      await storage.remove(e.path)
      toast.success(`${e.name} moved to Nextcloud's trash`)
      void load()
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const source = recentPlace ? recent : listing?.entries ?? null
  const matching = (source ?? []).filter((e) => !filter.trim() || e.name.toLowerCase().includes(filter.trim().toLowerCase()))
  // Recent stays newest first; folders follow the column you sort by.
  const entries = recentPlace ? matching : sortEntries(matching, sort)
  const sel = entries.find((e) => e.path === selected) ?? null
  const folders = listing?.entries.filter((e) => e.type === "dir").length ?? 0
  const files = (listing?.entries.length ?? 0) - folders
  const nextcloudLink = (e?: StorageEntry) => (info?.url ? (e?.fileId && e.type === "file" ? `${info.url}/f/${e.fileId}` : `${info.url}/apps/files/?dir=${encodeURIComponent(e?.type === "dir" ? e.path : dir)}`) : undefined)
  const openLabel = (e: StorageEntry) => e.type === "dir" ? "Open" : isTextFile(e) ? "Edit" : opensInDocs(e.name) ? "Open in Docs" : isOffice(e) ? "Open in Nextcloud" : isImage(e) ? "Preview" : "Download"

  /** Moves the selection through the list (one step) or, in icon view, by a row (as many tiles as fit across). */
  const step_ = (step: number) => {
    if (!entries.length) return
    const at = entries.findIndex((e) => e.path === selected)
    const next = entries[Math.min(Math.max(at < 0 ? 0 : at + step, 0), entries.length - 1)]
    setSelected(next.path)
    body.current?.querySelector(`[data-path="${CSS.escape(next.path)}"]`)?.scrollIntoView({ block: "nearest" })
  }
  const across = () => {
    const tiles = [...(body.current?.querySelectorAll<HTMLElement>("[data-path]") ?? [])]
    return Math.max(1, tiles.filter((t) => t.offsetTop === tiles[0]?.offsetTop).length)
  }
  const keys = (e: KeyboardEvent) => {
    if ((e.target as HTMLElement).closest("input, textarea, [role=menu], [role=dialog]")) return
    const grid = view === "grid"
    const run: Record<string, (() => void) | undefined> = {
      ArrowDown: () => (e.metaKey ? sel && open(sel) : step_(grid ? across() : 1)),
      ArrowUp: () => (e.metaKey ? !recentPlace && dir !== "/" && go(parentOf(dir)) : step_(grid ? -across() : -1)),
      ArrowRight: grid ? () => step_(1) : undefined,
      ArrowLeft: grid ? () => step_(-1) : undefined,
      Enter: sel ? () => open(sel) : undefined,
      " ": sel ? () => setLooking(true) : undefined,
      Backspace: e.metaKey && sel ? () => setAsk({ kind: "delete", entry: sel }) : undefined,
      Delete: sel ? () => setAsk({ kind: "delete", entry: sel }) : undefined,
    }
    const action = run[e.key]
    if (action) { e.preventDefault(); action() }
  }

  const actions = (e: StorageEntry) => (
    <>
      <DropdownMenuItem onSelect={() => open(e)}>{e.type === "dir" ? <><Folder /> Open</> : isTextFile(e) ? <><Pencil /> Edit</> : opensInDocs(e.name) ? <><Eye /> Open in Docs</> : isOffice(e) ? <><ArrowUpRight /> Open in Nextcloud</> : <><Download /> {isImage(e) ? "Preview" : "Download"}</>}</DropdownMenuItem>
      {e.type === "file" && (isTextFile(e) || isImage(e) || isOffice(e) || opensInDocs(e.name)) && <DropdownMenuItem onSelect={() => void downloadFile(e).catch((err) => toast.error((err as Error).message))}><Download /> Download</DropdownMenuItem>}
      {e.type === "file" && isShrinkable(e.name, e.size) && <DropdownMenuItem onSelect={() => void shrinkCopy(e)}><Minimize2 /> Make a smaller copy</DropdownMenuItem>}
      <DropdownMenuItem onSelect={() => setAsk({ kind: "rename", entry: e })}><Pencil /> Rename</DropdownMenuItem>
      <DropdownMenuItem onSelect={() => setAsk({ kind: "move", entry: e })}><FolderInput /> Move…</DropdownMenuItem>
      {nextcloudLink(e) && documentKind(e.name) && <DropdownMenuItem asChild><a href={nextcloudLink(e)} target="_blank" rel="noreferrer"><ArrowUpRight /> Open in Nextcloud</a></DropdownMenuItem>}
      {nextcloudLink(e) && !isOffice(e) && <DropdownMenuItem asChild><a href={nextcloudLink(e)} target="_blank" rel="noreferrer"><ArrowUpRight /> Open in Nextcloud</a></DropdownMenuItem>}
      <DropdownMenuSeparator />
      <DropdownMenuItem onSelect={() => setAsk({ kind: "delete", entry: e })} className="text-red-text"><Trash2 /> Delete</DropdownMenuItem>
    </>
  )

  if (info && !info.connected) {
    return (
      <>
        <PageHeader title="Files" />
        <WorkspaceGrid><GridItem span={2}><Panel category="files" title="Files">
          <EmptyState roomy icon={HardDrive} title={info.status === "error" ? "Nextcloud needs attention" : "Connect Nextcloud"} action={<Button onClick={() => useUi.getState().openSettings("connections", info.status ? undefined : "nextcloud")}>{info.status ? "Open connections" : "Connect Nextcloud"}</Button>}>
            {info.status === "error" ? info.message : "Use an app password from Nextcloud (Personal settings → Security). Your files stay in Nextcloud; Blackwall browses and edits them there."}
          </EmptyState>
        </Panel></GridItem></WorkspaceGrid>
      </>
    )
  }

  const shown = { entries, selected, onSelect: setSelected, onOpen: open, actions, showFolder: recentPlace }
  return (
    <div className="bw-files @container/files flex h-[calc(100dvh-var(--bw-header-h,56px)-3rem)] min-h-[30rem] flex-col overflow-hidden rounded-lg border border-line-soft bg-panel" data-category="files">
      {/* The page's actions live in its own toolbar below, so the window shows one toolbar row instead of two. */}
      <PageHeader title="Files" />
      <input ref={fileInput} type="file" multiple hidden onChange={(e) => (void upload(e.target.files ?? []), (e.target.value = ""))} />
      <div className="flex h-10 shrink-0 items-center gap-2 border-b border-line-soft px-2">
        {recentPlace ? <span className="flex items-center gap-1.5 px-1.5 text-[13px] font-semibold text-ink"><Clock className="size-4 text-muted-foreground" aria-hidden /> Recent</span> : <Crumbs path={dir} onGo={go} />}
        {!recentPlace && dir !== "/" && <Button variant="quiet" size="icon-sm" aria-pressed={favorites.includes(dir)} aria-label={favorites.includes(dir) ? "Remove this folder from Favourites" : "Add this folder to Favourites"} title={favorites.includes(dir) ? "Remove from Favourites" : "Add to Favourites"} onClick={() => toggleFavorite(dir)}>
          <Star className={favorites.includes(dir) ? "fill-amber-400 text-amber-400" : undefined} />
        </Button>}
        <span className="flex-1" />
        <label className="relative hidden @xl/files:block">
          <Search className="pointer-events-none absolute top-1/2 left-2 size-3.5 -translate-y-1/2 text-faint" aria-hidden />
          <input type="search" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder={recentPlace ? "Filter recent files" : "Filter this folder"} aria-label="Filter" className="h-[var(--bw-control-sm)] w-44 rounded-[var(--bw-control-radius)] border border-rim bg-well pr-2 pl-7 text-[13px] text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring placeholder:text-faint" />
        </label>
        <div role="group" aria-label="View" className="flex rounded-[6px] border border-line-soft p-0.5">
          {([["list", List, "List"], ["grid", LayoutGrid, "Icons"]] as const).map(([v, Icon, label]) => (
            <button key={v} type="button" aria-pressed={view === v} aria-label={`${label} view`} title={`${label} view`} onClick={() => setLayout({ view: v })} className={cn("grid size-6 place-items-center rounded-[4px]", view === v ? "bg-selected text-ink" : "text-muted-foreground hover:text-ink")}><Icon className="size-3.5" /></button>
          ))}
        </div>
        <Button variant="quiet" size="icon-sm" aria-pressed={showPreview} aria-label={showPreview ? "Hide preview" : "Show preview"} title={showPreview ? "Hide preview" : "Show preview"} onClick={() => setLayout({ preview: !showPreview })}><PanelRight /></Button>
        {!recentPlace && <Button variant="quiet" size="icon-sm" aria-label="New text file" title="New text file" onClick={() => setAsk({ kind: "newfile" })}><FileText /></Button>}
        <Button variant="quiet" size="icon-sm" aria-label="Reload" title="Reload" onClick={() => void load()} className={cn(loading && "animate-spin motion-reduce:animate-none")}><RotateCw /></Button>
        {inAssets && <Button variant="outline" size="sm" asChild><Link to={assetsHref} title="This folder is the Assets library: tags, alt text and where each picture is used"><ImageIcon /> <span className="hidden @3xl/files:inline">Manage in Assets</span></Link></Button>}
        {!recentPlace && <Button variant="outline" size="sm" title="New folder" onClick={() => setAsk({ kind: "folder" })}><FolderPlus /> <span className="hidden @3xl/files:inline">New folder</span></Button>}
        {!recentPlace && <Button size="sm" title="Upload files" onClick={() => fileInput.current?.click()}><Upload /> <span className="hidden @3xl/files:inline">Upload</span></Button>}
      </div>
      <div className="flex min-h-0 flex-1">
        <FilesSidebar place={place} onGo={goPlace} quota={quota} user={info?.user} />
        <div
          ref={body}
          tabIndex={0}
          aria-label={recentPlace ? "Recent files" : `Contents of ${dir === "/" ? "Nextcloud" : dir}`}
          onKeyDown={keys}
          onClick={(e) => { if (e.target === e.currentTarget) setSelected(null) }}
          className={cn("relative min-w-0 flex-1 overflow-y-auto bg-ground outline-none", dragOver && "bg-[color-mix(in_srgb,var(--bw-category)_8%,transparent)] ring-2 ring-[var(--bw-category)] ring-inset")}
          onDragOver={(e: DragEvent) => { if (!recentPlace && e.dataTransfer.types.includes("Files")) { e.preventDefault(); setDragOver(true) } }}
          onDragLeave={(e: DragEvent) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false) }}
          onDrop={(e: DragEvent) => { if (recentPlace) return; e.preventDefault(); setDragOver(false); void upload(e.dataTransfer.files) }}
        >
          {uploads.length > 0 && (
            <ul className="border-b border-line-soft px-3.5 py-2" aria-label="Uploading">
              {uploads.map((u) => (
                <li key={u.name} className="flex items-center gap-3 py-1 text-xs">
                  <span className="min-w-0 flex-1 truncate">{u.name}</span>
                  {u.note && <span className="shrink-0 text-muted-foreground">{u.note}</span>}
                  <span className="h-1.5 w-32 overflow-hidden rounded-full bg-off"><span className="block h-full rounded-full bg-[var(--bw-category)]" style={{ width: `${Math.round(u.progress * 100)}%` }} /></span>
                  <span className="w-9 text-right tabular-nums text-muted-foreground">{Math.round(u.progress * 100)}%</span>
                </li>
              ))}
            </ul>
          )}
          {error ? (
            <EmptyState icon={HardDrive} title={recentPlace ? "Couldn't list recent files" : "Couldn't open this folder"} action={<Button variant="outline" onClick={() => void load()}>Try again</Button>}>{error}</EmptyState>
          ) : !source ? (
            <p className="px-3.5 py-6 text-sm text-muted-foreground">Loading…</p>
          ) : entries.length ? (
            view === "grid" ? <FilesGrid {...shown} /> : <FilesList {...shown} sort={sort} onSort={(key) => setLayout({ sort: nextSort(sort, key) })} />
          ) : (
            <EmptyState icon={Folder} title={filter ? "Nothing matches" : recentPlace ? "Nothing changed lately" : "This folder is empty"} action={!filter && !recentPlace && <Button variant="outline" onClick={() => fileInput.current?.click()}><Upload /> Upload files</Button>}>
              {!filter && !recentPlace && "Drop files here to upload them."}
            </EmptyState>
          )}
        </div>
        {showPreview && <FilesPreview entry={sel} openLabel={sel ? openLabel(sel) : ""} onOpen={() => sel && open(sel)} actions={sel && actions(sel)} nextcloudUrl={recentPlace ? undefined : nextcloudLink()}
          summary={recentPlace ? <p>The 50 files changed most recently, in every folder, newest first.</p> : <>
            <p>{listing ? `${folders} ${folders === 1 ? "folder" : "folders"}, ${files} ${files === 1 ? "file" : "files"}.` : "Loading…"}</p>
            <p>Select something to see it here. Double-click or Return opens it; Space shows it larger; ⌘↑ goes up a folder.</p>
          </>} />}
      </div>

      {ask && (ask.kind === "rename" || ask.kind === "folder" || ask.kind === "newfile") && (
        <NameDialog ask={ask} dir={dir} onClose={() => setAsk(null)} onDone={(p) => { setAsk(null); void load().then(() => p && setSelected(p)) }} />
      )}
      {ask?.kind === "move" && <MoveDialog entry={ask.entry} onClose={() => setAsk(null)} onDone={() => { setAsk(null); void load() }} />}
      {ask?.kind === "delete" && (
        <Dialog open onOpenChange={(o) => !o && setAsk(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogTitle>Delete {ask.entry.name}?</DialogTitle>
            <DialogDescription>{ask.entry.type === "dir" ? "The folder and everything in it go" : "It goes"} to Nextcloud's trash bin, where you can restore it.</DialogDescription>
            <div className="flex justify-end gap-2">
              <Button variant="quiet" onClick={() => setAsk(null)}>Cancel</Button>
              <Button variant="destructive" onClick={() => { const e = ask.entry; setAsk(null); void remove(e) }}>Delete</Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
      {editing && <TextEditor entry={editing} onClose={() => setEditing(null)} onSaved={() => void load()} />}
      {shrinkAsk && <ShrinkDialog files={shrinkAsk.files} onChoose={(c) => { shrinkAsk.resolve(c); setShrinkAsk(null) }} />}
      {looking && sel && <QuickLook entry={sel} onStep={(step) => step_(step)} onClose={() => { setLooking(false); body.current?.focus() }} onDocs={() => { setLooking(false); useDocs.getState().open(sel.path) }} />}
    </div>
  )
}
