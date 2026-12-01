import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { DocIcon } from "./doc-icon"

/** Nextcloud's preview pictures, fetched once per file version and size. null: Nextcloud has none, so the file's icon shows. */
const cache = new Map<string, Promise<string | null>>()
const MAX_CACHED = 300

function preview(path: string, version: string, size: number): Promise<string | null> {
  const key = `${size}:${version}:${path}`
  let found = cache.get(key)
  if (!found) {
    found = fetch(`/api/storage/preview?path=${encodeURIComponent(path)}&size=${size}`, { headers: { "X-Blackwall": "1" } })
      .then(async (res) => (res.ok && (res.headers.get("content-type") ?? "").startsWith("image/") ? URL.createObjectURL(await res.blob()) : null))
      .catch(() => null)
    cache.set(key, found)
    if (cache.size > MAX_CACHED) {
      const [oldest, url] = cache.entries().next().value!
      cache.delete(oldest)
      void url.then((u) => u && URL.revokeObjectURL(u))
    }
  }
  return found
}

/** A file's first page or slide as Nextcloud draws it, or its icon until (or unless) there is one. */
export function FileThumb({ path, name, version = "", size = 96, className }: { path: string; name: string; version?: string; size?: number; className?: string }) {
  const [shown, setShown] = useState<{ key: string; url: string | null } | null>(null)
  const key = `${size}:${version}:${path}`
  useEffect(() => {
    let alive = true
    void preview(path, version, size).then((url) => alive && setShown({ key, url }))
    return () => { alive = false }
  }, [path, version, size, key])
  const url = shown?.key === key ? shown.url : null
  return (
    <span className={cn("grid shrink-0 place-items-center overflow-hidden rounded-[4px] border border-line-soft bg-well", className)}>
      {url ? <img src={url} alt="" className="size-full object-contain" draggable={false} /> : <DocIcon name={name} className="size-1/2 max-h-10 max-w-10" />}
    </span>
  )
}
