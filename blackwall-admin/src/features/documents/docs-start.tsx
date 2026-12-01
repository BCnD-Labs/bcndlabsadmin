import { formatDistanceToNow } from "date-fns"
import { FolderOpen, Search, X } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { parentOf, type EditingInfo } from "@/features/mikoshi/storage-api"
import { filesHref } from "@/lib/routes"
import { DocIcon, KINDS } from "./doc-icon"
import { FileThumb } from "./file-thumb"
import { useDocs } from "./docs-store"

/** The order New offers formats in: the Office three first, then whatever else the editor makes. */
const NEW_ORDER = ["docx", "xlsx", "pptx", "odt", "ods", "odp"]

/** What Docs shows with no document in front: start something new, open a file, or pick up a recent one. */
export function DocsStart({ edit, onNew, onOpen }: { edit: EditingInfo | null | undefined; onNew: (extension: string) => void; onOpen: () => void }) {
  const recent = useDocs((s) => s.recent)
  const open = useDocs((s) => s.open)
  const forget = useDocs((s) => s.forget)
  const creators = [...(edit?.creators ?? [])].sort((a, b) => (NEW_ORDER.indexOf(a.extension) + 99) % 99 - (NEW_ORDER.indexOf(b.extension) + 99) % 99).slice(0, 3)
  return (
    <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border border-line-soft bg-panel">
      <div className="mx-auto grid max-w-3xl gap-6 p-6">
        <section aria-labelledby="docs-new" className="grid gap-2">
          <h2 id="docs-new" className="bw-label text-muted-foreground">New</h2>
          {creators.length ? (
            <div className="grid grid-cols-3 gap-3">
              {creators.map((c) => (
                <button key={c.id} type="button" onClick={() => onNew(c.extension)} className="flex flex-col items-start gap-3 rounded-lg border border-line-soft bg-raised p-4 text-left hover:border-line hover:bg-selected">
                  <DocIcon name={`x.${c.extension}`} className="size-7" />
                  <span className="text-[13px] font-medium text-ink">{KINDS[c.extension]?.label ?? c.name}</span>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-muted-foreground">{edit === undefined ? "Checking the office editor…" : "Creating and editing documents needs Nextcloud Office (Collabora). Until it is set up, documents open in the quick viewer."}</p>
          )}
        </section>
        <section aria-labelledby="docs-open" className="grid gap-2">
          <h2 id="docs-open" className="bw-label text-muted-foreground">Open</h2>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={onOpen}><Search /> Find a document…</Button>
            <Button variant="outline" asChild><Link to={filesHref}><FolderOpen /> Files</Link></Button>
          </div>
        </section>
        <section aria-labelledby="docs-recent" className="grid gap-2">
          <h2 id="docs-recent" className="bw-label text-muted-foreground">Recent</h2>
          {recent.length ? (
            <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line-soft">
              {recent.map((r) => (
                <li key={r.path} className="group flex items-center gap-1 pr-1 hover:bg-raised">
                  <button type="button" onClick={() => open(r.path)} title={r.path} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left">
                    <FileThumb path={r.path} name={r.name} size={96} className="h-9 w-12" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-ink">{r.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">{parentOf(r.path)}</span>
                    </span>
                    <span className="shrink-0 text-xs text-faint">{formatDistanceToNow(new Date(r.at), { addSuffix: true })}</span>
                  </button>
                  <Button variant="quiet" size="icon-sm" aria-label={`Remove ${r.name} from Recent`} title="Remove from Recent" className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100" onClick={() => forget(r.path)}><X /></Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[13px] text-muted-foreground">Documents you open show here. Files and links on tasks, notes and courses open in Docs too.</p>
          )}
        </section>
      </div>
    </div>
  )
}
