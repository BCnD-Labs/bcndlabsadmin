import { ArrowUpRight, Star } from "lucide-react"
import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { FileThumb } from "@/features/documents/file-thumb"
import { formatSize, parentOf, type StorageEntry } from "@/features/mikoshi/storage-api"
import { EntryIcon, hasPreview } from "./entry-icon"
import { ActionItems, keepFieldFocus, type FileAction } from "./files-actions"
import { kindOf } from "./files-layout"
import { useFilesPrefs } from "./files-store"
import { when } from "./files-views"

/** The right-hand pane: what you selected, large, with its details and what you can do with it. */
export function FilesPreview({ entry, summary, openLabel, onOpen, actions, nextcloudUrl }: {
  entry: StorageEntry | null
  summary: ReactNode
  openLabel: string
  onOpen: () => void
  actions: FileAction[]
  nextcloudUrl?: string
}) {
  const favorites = useFilesPrefs((s) => s.favorites)
  const toggle = useFilesPrefs((s) => s.toggleFavorite)
  return (
    <aside aria-label="Preview" className="flex w-64 shrink-0 flex-col gap-3 overflow-y-auto border-l border-line-soft bg-panel p-3 @max-4xl/files:hidden">
      {entry ? <>
        {hasPreview(entry) ? <FileThumb path={entry.path} name={entry.name} version={entry.etag} size={512} className="aspect-[4/3] w-full" />
          : <span className="grid aspect-[4/3] w-full place-items-center rounded-[4px] bg-well"><EntryIcon entry={entry} className="size-14" /></span>}
        <div className="flex items-start gap-1">
          <p className="min-w-0 flex-1 break-words text-[13px] font-semibold text-ink">{entry.name}</p>
          {entry.type === "dir" && <Button variant="quiet" size="icon-sm" aria-pressed={favorites.includes(entry.path)} aria-label={favorites.includes(entry.path) ? "Remove from Favourites" : "Add to Favourites"} title={favorites.includes(entry.path) ? "Remove from Favourites" : "Add to Favourites"} onClick={() => toggle(entry.path)}>
            <Star className={favorites.includes(entry.path) ? "fill-amber-400 text-amber-400" : undefined} />
          </Button>}
        </div>
        <dl className="grid gap-1 text-xs">
          {[["Kind", kindOf(entry)], ["Size", entry.size ? formatSize(entry.size) : "—"], ["Modified", when(entry.modified)], ["Where", parentOf(entry.path)]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="min-w-0 break-all text-right text-ink">{v}</dd></div>
          ))}
        </dl>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={onOpen}>{openLabel}</Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild><Button size="sm" variant="outline">More</Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52" onCloseAutoFocus={keepFieldFocus}><ActionItems actions={actions} menu="dropdown" /></DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="text-[11px] text-faint">Space shows it larger. Return opens it.</p>
      </> : <div className="grid gap-2 text-[13px] text-muted-foreground">
        {summary}
        {nextcloudUrl && <a href={nextcloudUrl} target="_blank" rel="noreferrer" className="bw-action-link"><ArrowUpRight className="size-3.5" /> Open in Nextcloud</a>}
      </div>}
    </aside>
  )
}
