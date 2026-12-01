import { File, FileCode2, FileImage, FileSpreadsheet, FileText, Folder } from "lucide-react"
import { cn } from "@/lib/utils"
import { isImage, isOffice, isTextFile, type StorageEntry } from "@/features/mikoshi/storage-api"

export function EntryIcon({ entry, className }: { entry: StorageEntry; className?: string }) {
  const Icon = entry.type === "dir" ? Folder : isImage(entry) ? FileImage : /\.(xlsx?|ods|csv)$/i.test(entry.name) ? FileSpreadsheet : isOffice(entry) || /\.(md|txt|pdf)$/i.test(entry.name) ? FileText : isTextFile(entry) ? FileCode2 : File
  return <Icon className={cn("size-4 shrink-0", entry.type === "dir" ? "text-[var(--bw-category)]" : "text-muted-foreground", className)} strokeWidth={1.8} aria-hidden />
}

/** Files Nextcloud can draw a preview picture of (first page, slide or the picture itself). */
export const hasPreview = (e: StorageEntry) => e.type === "file" && (isImage(e) || isOffice(e) || /\.(pdf|heic|svg|txt|md)$/i.test(e.name))
