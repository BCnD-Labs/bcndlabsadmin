import { format } from "date-fns"
import { ArrowDown, ArrowUp, MoreHorizontal } from "lucide-react"
import { useEffect, useRef, type DragEvent, type HTMLAttributes, type MouseEvent } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FileThumb } from "@/features/documents/file-thumb"
import { formatSize, parentOf, type StorageEntry } from "@/features/mikoshi/storage-api"
import { timeFmt } from "@/lib/dates"
import { cn } from "@/lib/utils"
import { EntryIcon, hasPreview } from "./entry-icon"
import { ActionItems, keepFieldFocus, type FileAction } from "./files-actions"
import { kindOf, type FilesSort, type SortKey } from "./files-layout"

export const when = (iso: string) => {
  const d = new Date(iso)
  return d.getFullYear() === new Date().getFullYear() ? format(d, `MMM d, ${timeFmt()}`) : format(d, "MMM d, yyyy")
}

/** Props a folder (row, tile, crumb or sidebar item) takes to accept files dragged onto it. */
export type DropProps = Pick<HTMLAttributes<HTMLElement>, "onDragOver" | "onDragLeave" | "onDrop"> & { "data-drop"?: boolean }

export interface ViewProps {
  entries: StorageEntry[]
  selected: readonly string[]
  onPick: (path: string, event: MouseEvent) => void
  onOpen: (entry: StorageEntry) => void
  actions: (entry: StorageEntry) => FileAction[]
  /** The item being renamed in place, if any; `name` is null when the rename was cancelled. */
  renaming: string | null
  onRename: (entry: StorageEntry, name: string | null) => void
  onDragItem: (entry: StorageEntry, event: DragEvent) => void
  droppable: (path: string) => DropProps
  /** Recent lists files from every folder, so each row says where it lives. */
  showFolder?: boolean
}

function Actions({ entry, actions }: { entry: StorageEntry; actions: ViewProps["actions"] }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="quiet" size="icon-sm" aria-label={`Actions for ${entry.name}`} className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100" onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}><MoreHorizontal /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52" onCloseAutoFocus={keepFieldFocus}><ActionItems actions={actions(entry)} menu="dropdown" /></DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The name, edited in place: Return keeps it, Escape cancels, clicking away keeps it. The extension starts unselected, as in Finder. */
function RenameField({ entry, onDone, className }: { entry: StorageEntry; onDone: (name: string | null) => void; className?: string }) {
  const finished = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  // Focus after the menu that started the rename (if any) has let go of focus, so it can't pull focus straight back and end the rename.
  useEffect(() => {
    const timer = setTimeout(() => {
      const input = field.current
      if (!input) return
      input.focus()
      const dot = input.value.lastIndexOf(".")
      input.setSelectionRange(0, entry.type === "file" && dot > 0 ? dot : input.value.length)
    }, 0)
    return () => clearTimeout(timer)
  }, [entry.type])
  const finish = (name: string | null) => {
    if (finished.current) return
    finished.current = true
    onDone(name)
  }
  return (
    <input ref={field} defaultValue={entry.name} aria-label={`New name for ${entry.name}`} spellCheck={false} maxLength={240}
      onKeyDown={(e) => { e.stopPropagation(); if (e.key === "Enter") finish(e.currentTarget.value); else if (e.key === "Escape") finish(null) }}
      onBlur={(e) => finish(e.currentTarget.value)} onClick={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
      className={cn("min-w-0 rounded-[3px] border border-[var(--bw-blue)] bg-well px-1 text-ink outline-none", className)} />
  )
}

/** What every row and tile shares: selection, opening, dragging, and (for folders) taking a drop. */
function itemProps(e: StorageEntry, p: ViewProps) {
  const on = p.selected.includes(e.path)
  return {
    "data-path": e.path,
    "aria-selected": on,
    draggable: p.renaming !== e.path,
    onClick: (event: MouseEvent) => p.onPick(e.path, event),
    onDoubleClick: () => p.onOpen(e),
    onDragStart: (event: DragEvent) => p.onDragItem(e, event),
    ...(e.type === "dir" ? p.droppable(e.path) : {}),
    on,
  }
}
const dropRing = "data-[drop=true]:bg-[color-mix(in_srgb,var(--bw-category)_14%,transparent)] data-[drop=true]:outline-2 data-[drop=true]:-outline-offset-2 data-[drop=true]:outline-[var(--bw-category)]"

/** Finder's list view: sortable columns, one line per item. */
export function FilesList(p: ViewProps & { sort: FilesSort; onSort: (key: SortKey) => void }) {
  const { entries, actions, showFolder, sort, onSort } = p
  const head = (key: SortKey, label: string, className?: string) => (
    <th className={cn("sticky top-0 z-[1] bg-panel py-0 font-normal", className)} aria-sort={sort.key === key ? (sort.descending ? "descending" : "ascending") : undefined}>
      <button type="button" onClick={() => onSort(key)} className={cn("flex h-7 w-full items-center gap-1 px-2 hover:text-ink", className?.includes("text-right") && "justify-end", sort.key === key && "text-ink-2")}>
        {label}{sort.key === key && (sort.descending ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUp className="size-3" aria-hidden />)}
      </button>
    </th>
  )
  return (
    <table className="w-full table-fixed text-left text-[13px] select-none" aria-multiselectable>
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
        {entries.map((e) => {
          const { on, ...rest } = itemProps(e, p)
          return (
            <tr key={e.path} {...rest} className={cn("group h-8 cursor-default border-b border-line-soft/60", on ? "bg-selected" : "hover:bg-raised", dropRing)} data-testid="storage-row">
              <td className="py-0 pl-3.5"><span className="flex min-w-0 items-center gap-2.5"><EntryIcon entry={e} />
                {p.renaming === e.path ? <RenameField entry={e} onDone={(name) => p.onRename(e, name)} className="h-6 flex-1" /> : <span className="min-w-0 truncate text-ink">{e.name}</span>}
              </span></td>
              {showFolder && <td className="hidden truncate px-2 text-xs text-muted-foreground @2xl/files:table-cell" title={parentOf(e.path)}>{parentOf(e.path)}</td>}
              <td className="hidden px-2 text-xs text-muted-foreground @xl/files:table-cell">{when(e.modified)}</td>
              <td className="hidden px-2 text-right text-xs text-muted-foreground tabular-nums @lg/files:table-cell">{e.type === "dir" ? (e.size ? formatSize(e.size) : "—") : formatSize(e.size)}</td>
              <td className="hidden truncate px-2 text-xs text-muted-foreground @3xl/files:table-cell">{kindOf(e)}</td>
              <td className="pr-1.5 text-right"><Actions entry={e} actions={actions} /></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

/** Icon view: each file as its preview picture (first page, slide or the picture itself), folders as folders. */
export function FilesGrid(p: ViewProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(8.5rem,1fr))] gap-2 p-3 select-none" role="listbox" aria-multiselectable aria-label="Files">
      {p.entries.map((e) => {
        const { on, ...rest } = itemProps(e, p)
        return (
          <div key={e.path} role="option" {...rest} title={e.name} className={cn("group relative flex cursor-default flex-col items-center gap-1.5 rounded-lg p-2", on ? "bg-selected" : "hover:bg-raised", dropRing)} data-testid="storage-tile">
            {hasPreview(e) ? <FileThumb path={e.path} name={e.name} version={e.etag} size={256} className="pointer-events-none aspect-[4/3] w-full" />
              : <span className="pointer-events-none grid aspect-[4/3] w-full place-items-center"><EntryIcon entry={e} className="size-10" /></span>}
            {p.renaming === e.path ? <RenameField entry={e} onDone={(name) => p.onRename(e, name)} className="h-6 w-full text-center text-xs" />
              : <span className={cn("line-clamp-2 w-full break-words text-center text-xs", on ? "text-ink" : "text-ink-2")}>{e.name}</span>}
            <span className="absolute top-1 right-1"><Actions entry={e} actions={p.actions} /></span>
          </div>
        )
      })}
    </div>
  )
}
