import { Download, ExternalLink, FolderOpen, House, Plus, Search, X } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { PageHeader } from "@/components/common/page-header"
import { Button } from "@/components/ui/button"
import { downloadFile, fetchFile, parentOf, storage, type EditingInfo, type StorageInfo } from "@/features/mikoshi/storage-api"
import { filesHref } from "@/lib/routes"
import { cn } from "@/lib/utils"
import { DocumentPane } from "./document-viewer"
import { KIND_LABEL, documentKind, isPdf, opensInDocs } from "./document-kind"
import { DocIcon } from "./doc-icon"
import { DocsStart } from "./docs-start"
import { useDocs, type OpenDoc } from "./docs-store"
import { EditorPane } from "./editor-pane"
import { NewDocumentDialog } from "./new-document-dialog"
import { DocsFind } from "./docs-find"
import { canEditFile } from "./editing"

function QuickView({ doc, saved }: { doc: OpenDoc; saved: number }) {
  // `saved` is part of the key, so after leaving the editor the viewer remounts and fetches the file again, showing what was just saved.
  const load = useCallback(() => fetchFile(doc.path), [doc.path])
  return <DocumentPane key={`${doc.path}:${saved}`} name={doc.name} load={load} />
}

/**
 * Docs: its own app for documents kept in Nextcloud, one tab each, with a start screen (New, Find, Recent).
 * Office files open in Nextcloud Office (Collabora) when it is set up, which draws them the way Office does and saves as you type;
 * the quick viewer (drawn in the app, read-only) is a switch away, and is what shows when the editor isn't set up. PDFs use the built-in PDF viewer.
 */
export function DocsPage() {
  const docs = useDocs((s) => s.docs)
  const active = useDocs((s) => s.active)
  const activate = useDocs((s) => s.activate)
  const close = useDocs((s) => s.close)
  const quick = useDocs((s) => s.quick)
  const setQuick = useDocs((s) => s.setQuick)
  const saved = useDocs((s) => s.saved)
  const [info, setInfo] = useState<StorageInfo | null>(null)
  /** undefined while asking Nextcloud whether the editor is set up, so a document isn't drawn twice (viewer, then editor). */
  const [edit, setEdit] = useState<EditingInfo | null | undefined>(undefined)
  const [creating, setCreating] = useState<string | null>(null)
  const [finding, setFinding] = useState(false)
  /** Editors start when their tab is first shown, then stay alive so switching tabs doesn't reload one mid-edit. */
  const [started, setStarted] = useState<string[]>([])
  useEffect(() => {
    storage.info().then(setInfo).catch(() => undefined)
    storage.editInfo().then(setEdit).catch(() => setEdit(null))
  }, [])
  const doc = docs.find((d) => d.path === active) ?? null
  const viewable = (d: OpenDoc) => !!documentKind(d.name) || isPdf(d.name)
  /** In the editor unless switched to the quick viewer; files the viewer can't draw (older Office, OpenDocument) always use the editor. */
  const inEditor = (d: OpenDoc) => canEditFile(edit ?? null, d.name) && (!quick.includes(d.path) || !viewable(d))
  const showingEditor = !!doc && inEditor(doc)
  // Remembered while rendering (not in an effect) so the editor starts in the same pass that first shows its tab.
  if (doc && showingEditor && !started.includes(doc.path)) setStarted([...started, doc.path])
  const editors = docs.filter((d) => inEditor(d) && started.includes(d.path))
  const kind = doc ? documentKind(doc.name) : null
  const canSwitch = !!doc && canEditFile(edit ?? null, doc.name) && !!kind
  const subtitle = !doc ? undefined : showingEditor ? "Nextcloud Office" : isPdf(doc.name) ? "PDF" : kind ? `${KIND_LABEL[kind]} · quick view, layout may differ` : undefined
  const pick = (path: string) => {
    setFinding(false)
    if (opensInDocs(path)) useDocs.getState().open(path)
    else toast.error("Docs opens Word, Excel, PowerPoint, OpenDocument and PDF files. Use Files for anything else.")
  }
  return (
    <div className="bw-docs-workspace flex h-full min-h-[24rem] flex-col gap-2" onKeyDown={(e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "o") { e.preventDefault(); setFinding(true) } }}>
      <PageHeader title="Docs" subtitle={subtitle} actions={<>
        {!!edit?.creators.length && <Button variant="outline" size="sm" onClick={() => setCreating("docx")}><Plus /> New</Button>}
        <Button variant="outline" size="sm" title="Find a document (⌘O)" onClick={() => setFinding(true)}><Search /> Find</Button>
        <Button variant="outline" size="sm" asChild><Link to={filesHref}><FolderOpen /> Files</Link></Button>
      </>} />
      {creating && edit && <NewDocumentDialog creators={edit.creators} initial={creating} onClose={() => setCreating(null)} />}
      {finding && <DocsFind onClose={() => setFinding(false)} onPick={pick} />}
      <div className="flex items-center gap-2">
        <div role="tablist" aria-label="Open documents" className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
          <button type="button" role="tab" aria-selected={!doc} aria-label="Start" title="Start: new, find and recent documents" onClick={() => activate(null)}
            className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-[6px] border", !doc ? "border-line bg-selected text-ink" : "border-line-soft text-muted-foreground hover:text-ink")}><House className="size-4" aria-hidden /></button>
          {docs.map((d) => {
            const on = d.path === doc?.path
            return (
              <div key={d.path} className={cn("flex h-8 max-w-56 shrink-0 items-center rounded-[6px] border text-xs", on ? "border-line bg-selected text-ink" : "border-line-soft text-muted-foreground hover:text-ink")}>
                <button type="button" role="tab" aria-selected={on} title={d.path} onClick={() => activate(d.path)} className="flex min-w-0 flex-1 items-center gap-1.5 pl-2 pr-1 text-left"><DocIcon name={d.name} className="size-3.5" /><span className="truncate">{d.name}</span></button>
                <button type="button" aria-label={`Close ${d.name}`} onClick={() => close(d.path)} className="grid size-6 shrink-0 place-items-center rounded-[4px] text-faint hover:bg-raised hover:text-ink"><X className="size-3.5" aria-hidden /></button>
              </div>
            )
          })}
        </div>
        {canSwitch && <div role="group" aria-label="How to show this document" className="flex shrink-0 rounded-[6px] border border-line-soft p-0.5 text-xs">
          {([["Edit", true], ["Quick view", false]] as const).map(([label, editing]) => (
            <button key={label} type="button" aria-pressed={showingEditor === editing} onClick={() => setQuick(doc.path, !editing)}
              title={editing ? "Nextcloud Office: exact layout, saves as you type" : "Drawn in the app: fast and read-only, layout may differ"}
              className={cn("rounded-[4px] px-2.5 py-1", showingEditor === editing ? "bg-selected text-ink" : "text-muted-foreground hover:text-ink")}>{label}</button>
          ))}
        </div>}
        {doc && <Button variant="outline" size="xs" onClick={() => void downloadFile({ name: doc.name, path: doc.path, type: "file", size: 0, modified: "" }).catch((e) => toast.error((e as Error).message))}><Download /> Download</Button>}
        {doc && info?.url && <Button asChild variant="outline" size="xs"><a href={`${info.url}/apps/files/?dir=${encodeURIComponent(parentOf(doc.path))}`} target="_blank" rel="noreferrer"><ExternalLink /> Nextcloud</a></Button>}
      </div>
      {!doc ? <DocsStart edit={edit} onNew={setCreating} onOpen={() => setFinding(true)} /> : (
        <div className="relative min-h-0 flex-1">
          {edit === undefined && !isPdf(doc.name) ? <p className="p-4 text-sm text-muted-foreground">Opening {doc.name}…</p>
            : !showingEditor && <div className="h-full" role="tabpanel"><QuickView doc={doc} saved={saved} /></div>}
          {editors.map((d) => <EditorPane key={d.path} path={d.path} name={d.name} active={showingEditor && d.path === doc.path} />)}
        </div>
      )}
    </div>
  )
}
