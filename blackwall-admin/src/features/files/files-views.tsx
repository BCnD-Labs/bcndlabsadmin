import { format } from "date-fns"
import { ArrowDown, ArrowUp, MoreHorizontal } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FileThumb } from "@/features/documents/file-thumb"
import { formatSize, parentOf, type StorageEntry } from "@/features/mikoshi/storage-api"
import { timeFmt } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { EntryIcon, hasPreview } from "./entry-icon"
import { kindOf, type FilesSort, type SortKey } from "./files-layout"

export const when = (iso: string) => {
  const d = new Date(iso)
  return d.getFullYear() === new Date().getFullYear() ? format(d, `MMM d, ${timeFmt()}`) : format(d, "MMM d, yyyy")
}

export interface ViewProps {
  entries: StorageEntry[]
  selected: string | null
  onSelect: (path: string) => void
  onOpen: (entry: StorageEntry) => void
  actions: (entry: StorageEntry) => ReactNode
  /** Recent lists files from every folder, so each row says where it lives. */
  showFolder?: boolean
}

function Actions({ entry, actions }: { entry: StorageEntry; actions: ViewProps["actions"] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="quiet" size="icon-sm" aria-label={`Actions for ${entry.name}`} className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100" onDoubleClick={(e) => e.stopPropagation()}><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">{actions(entry)}</DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Finder's list view: sortable columns, one line per item. */
export function FilesList({ entries, selected, onSelect, onOpen, actions, showFolder, sort, onSort }: ViewProps & { sort: FilesSort; onSort: (key: SortKey) => void }) {
  const head = (key: SortKey, label: string, className?: string) => (
    <th className={cn("sticky top-0 z-[1] bg-panel py-0 font-normal", className)} aria-sort={sort.key === key ? (sort.descending ? "descending" : "ascending") : undefined}>
      <button type="button" onClick={() => onSort(key)} className={cn("flex h-7 w-full items-center gap-1 px-2 hover:text-ink", className?.includes("text-right") && "justify-end", sort.key === key && "text-ink-2")}>
        {label}{sort.key === key && (sort.descending ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUp className="size-3" aria-hidden />)}
      </button>
    </th>
  )
  return (
    <table className="w-full table-fixed text-left text-[13px]">
      <thead className="text-[11px] text-faint">
        <tr className="border-b border-line-soft">
          {head("name", "Name", "pl-1.5")}
          {showFolder && <th className="sticky top-0 z-[1] hidden w-48 bg-panel px-2 font-normal @2xl/files:table-cell">Folder</th>}
          {head("modified", "Modified", "hidden w-40 @xl/files:table-cell")}
          {head("size", "Size", "hidden w-24 text-right @lg/files:table-cell")}
          {head("kind", "Kind", "hidden w-28 @3xl/files:table-cell")}
          <th className="sticky top-0 z-[1] w-10 bg-panel"><span className="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {entries.map((e) => (
          <tr key={e.path} data-path={e.path} aria-selected={selected === e.path} onClick={() => onSelect(e.path)} onDoubleClick={() => onOpen(e)}
            className={cn("group h-8 cursor-default border-b border-line-soft/60", selected === e.path ? "bg-selected" : "hover:bg-raised")} data-testid="storage-row">
            <td className="py-0 pl-3.5"><span className="flex min-w-0 items-center gap-2.5"><EntryIcon entry={e} /><span className="min-w-0 truncate text-ink">{e.name}</span></span></td>
            {showFolder && <td className="hidden truncate px-2 text-xs text-muted-foreground @2xl/files:table-cell" title={parentOf(e.path)}>{parentOf(e.path)}</td>}
            <td className="hidden px-2 text-xs text-muted-foreground @xl/files:table-cell">{when(e.modified)}</td>
            <td className="hidden px-2 text-right text-xs text-muted-foreground tabular-nums @lg/files:table-cell">{e.type === "dir" ? (e.size ? formatSize(e.size) : "—") : formatSize(e.size)}</td>
            <td className="hidden truncate px-2 text-xs text-muted-foreground @3xl/files:table-cell">{kindOf(e)}</td>
            <td className="pr-1.5 text-right"><Actions entry={e} actions={actions} /></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Icon view: each file as its preview picture (first page, slide or the picture itself), folders as folders. */
export function FilesGrid({ entries, selected, onSelect, onOpen, actions }: ViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 p-3">
      {entries.map((e) => (
        <div key={e.path} data-path={e.path} aria-selected={selected === e.path} onClick={() => onSelect(e.path)} onDoubleClick={() => onOpen(e)} title={e.name}
          className={cn("group relative flex cursor-default flex-col items-center gap-1.5 rounded-lg p-2", selected === e.path ? "bg-selected" : "hover:bg-raised")} data-testid="storage-tile">
          {hasPreview(e) ? <FileThumb path={e.path} name={e.name} version={e.etag} size={256} className="aspect-[4/3] w-full" />
            : <span className="grid aspect-[4/3] w-full place-items-center"><EntryIcon entry={e} className="size-10" /></span>}
          <span className={cn("line-clamp-2 w-full break-words text-center text-xs", selected === e.path ? "text-ink" : "text-ink-2")}>{e.name}</span>
          <span className="absolute top-1 right-1"><Actions entry={e} actions={actions} /></span>
        </div>
      ))}
    </div>
  )
}
