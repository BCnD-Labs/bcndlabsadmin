import { formatDistanceToNow } from "date-fns"
import { FileSpreadsheet, FileText, FileType, FolderOpen, Presentation, Search, X, type LucideIcon } from "lucide-react"
import { Link } from "react-router-dom"
import { Button } from "@/components/ui/button"
import { parentOf, type EditingInfo } from "@/features/mikoshi/storage-api"
import { filesHref } from "@/lib/routes"
import { extensionOf } from "./editing"
import { useDocs } from "./docs-store"

/** Each kind of document gets its own icon and colour, the way Office does, so a list of files reads at a glance. */
const KINDS: Record<string, { icon: LucideIcon; color: string; label: string }> = {
  docx: { icon: FileText, color: "#4a8fe7", label: "Word document" },
  odt: { icon: FileText, color: "#4a8fe7", label: "Text document" },
  xlsx: { icon: FileSpreadsheet, color: "#3fa36b", label: "Excel workbook" },
  ods: { icon: FileSpreadsheet, color: "#3fa36b", label: "Spreadsheet" },
  pptx: { icon: Presentation, color: "#e0743c", label: "PowerPoint" },
  odp: { icon: Presentation, color: "#e0743c", label: "Presentation" },
  pdf: { icon: FileType, color: "#e05252", label: "PDF" },
}
KINDS.doc = KINDS.docx; KINDS.rtf = KINDS.docx; KINDS.xls = KINDS.xlsx; KINDS.ppt = KINDS.pptx

export function DocIcon({ name, className = "size-4" }: { name: string; className?: string }) {
  const kind = KINDS[extensionOf(name)]
  const Icon = kind?.icon ?? FileText
  return <Icon className={`shrink-0 ${className}`} style={{ color: kind?.color }} aria-hidden />
}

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
                    <DocIcon name={r.name} className="size-5" />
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
