import { Clock, Folder, HardDrive, ImageIcon, Star } from "lucide-react"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { formatSize } from "@/features/mikoshi/storage-api"
import { usePrefs } from "@/stores/prefs"
import { useFilesPrefs } from "./files-store"
import type { DropProps } from "./files-views"

/** Where Files can be: the whole Nextcloud, files changed lately, the Assets library and your favourite folders. */
export type Place = { kind: "folder"; path: string } | { kind: "recent" }

function Item({ icon, label, active, onClick, title, drop }: { icon: ReactNode; label: string; active: boolean; onClick: () => void; title?: string; drop?: DropProps }) {
  return (
    <button type="button" onClick={onClick} title={title ?? label} aria-current={active ? "page" : undefined} {...drop}
      className={cn("flex h-7 w-full items-center gap-2 rounded-[5px] px-2 text-left text-[13px] [&_svg]:size-4 [&_svg]:shrink-0 data-[drop=true]:bg-[color-mix(in_srgb,var(--bw-category)_18%,transparent)] data-[drop=true]:text-ink", active ? "bg-selected font-medium text-ink" : "text-ink-2 hover:bg-raised hover:text-ink")}>
      {icon}<span className="min-w-0 truncate">{label}</span>
    </button>
  )
}

/** Folders in the sidebar take files dragged onto them, like Finder's. */
export function FilesSidebar({ place, onGo, quota, user, droppable }: { place: Place; onGo: (place: Place) => void; quota?: { used: number; free: number }; user?: string; droppable: (path: string) => DropProps }) {
  const favorites = useFilesPrefs((s) => s.favorites)
  const assets = usePrefs((s) => s.assetsFolder)
  const here = (path: string) => place.kind === "folder" && place.path === path
  const total = quota && quota.free >= 0 ? quota.used + quota.free : 0
  return (
    <nav aria-label="Places" className="flex w-44 shrink-0 flex-col gap-3 overflow-y-auto border-r border-line-soft bg-panel p-2 @max-3xl/files:hidden">
      <div className="grid gap-0.5">
        <p className="bw-label px-2 pb-1 text-faint">Places</p>
        <Item icon={<HardDrive className="text-[var(--bw-category)]" />} label="Nextcloud" title={user ? `${user}'s Nextcloud` : "Nextcloud"} active={here("/")} onClick={() => onGo({ kind: "folder", path: "/" })} drop={droppable("/")} />
        <Item icon={<Clock />} label="Recent" title="Files changed most recently, in every folder" active={place.kind === "recent"} onClick={() => onGo({ kind: "recent" })} />
        <Item icon={<ImageIcon />} label="Assets" title={`The Assets library (${assets})`} active={here(assets)} onClick={() => onGo({ kind: "folder", path: assets })} drop={droppable(assets)} />
      </div>
      <div className="grid gap-0.5">
        <p className="bw-label px-2 pb-1 text-faint">Favourites</p>
        {favorites.length ? favorites.map((path) => (
          <Item key={path} icon={<Folder className="text-[var(--bw-category)]" />} label={path.split("/").at(-1) ?? path} title={path} active={here(path)} onClick={() => onGo({ kind: "folder", path })} drop={droppable(path)} />
        )) : <p className="flex gap-1.5 px-2 text-xs text-faint"><Star className="mt-0.5 size-3 shrink-0" aria-hidden />Star a folder to keep it here.</p>}
      </div>
      {quota && <div className="mt-auto grid gap-1 px-2 pb-1 text-[11px] text-muted-foreground">
        {total > 0 && <span className="h-1 overflow-hidden rounded-full bg-off"><span className="block h-full rounded-full bg-[var(--bw-category)]" style={{ width: `${Math.min(100, (quota.used / total) * 100)}%` }} /></span>}
        <span>{formatSize(quota.used)} used{total > 0 && ` of ${formatSize(total)}`}</span>
      </div>}
    </nav>
  )
}
