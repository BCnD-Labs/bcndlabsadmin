import { Download, Eye } from "lucide-react"
import { Suspense, lazy, useEffect, useState, type KeyboardEvent } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { opensInDocs } from "@/features/documents/document-kind"
import { FileThumb } from "@/features/documents/file-thumb"
import { downloadFile, fetchFile, formatSize, isImage, isTextFile, storage, type StorageEntry } from "@/features/mikoshi/storage-api"
import { EntryIcon, hasPreview } from "./entry-icon"

const PdfView = lazy(() => import("@/features/documents/pdf-view"))
const MEDIA_LIMIT = 200 * 1024 * 1024
const isVideo = (e: StorageEntry) => /\.(mp4|m4v|mov|webm)$/i.test(e.name)
const isAudio = (e: StorageEntry) => /\.(mp3|m4a|aac|wav|ogg|flac)$/i.test(e.name)

/** The file itself, as large as the window allows: pictures, PDFs, video and audio play here; documents show their first page. */
function Body({ entry, onDocs }: { entry: StorageEntry; onDocs: () => void }) {
  const [blob, setBlob] = useState<{ path: string; blob: Blob; url: string } | null>(null)
  const [text, setText] = useState<{ path: string; text: string } | null>(null)
  const pdf = /\.pdf$/i.test(entry.name)
  const media = (isImage(entry) || isVideo(entry) || isAudio(entry) || pdf) && entry.size <= MEDIA_LIMIT
  useEffect(() => {
    let alive = true, made: string | null = null
    if (media) fetchFile(entry.path).then((b) => { if (alive) setBlob({ path: entry.path, blob: b, url: (made = URL.createObjectURL(b)) }) }).catch((e) => toast.error((e as Error).message))
    else if (isTextFile(entry) && entry.size <= 512 * 1024) storage.readText(entry.path).then((t) => alive && setText({ path: entry.path, text: t.text })).catch(() => undefined)
    return () => { alive = false; if (made) URL.revokeObjectURL(made) }
  }, [entry, media])
  const mine = blob?.path === entry.path ? blob : null
  if (media && !mine) return <p className="m-auto text-sm text-muted-foreground">Loading…</p>
  if (mine && pdf) return <Suspense fallback={null}><PdfView blob={mine.blob} name={entry.name} /></Suspense>
  if (mine && isImage(entry)) return <img src={mine.url} alt={entry.name} className="m-auto max-h-full max-w-full object-contain" />
  if (mine && isVideo(entry)) return <video src={mine.url} controls autoPlay className="m-auto max-h-full max-w-full" />
  if (mine && isAudio(entry)) return <audio src={mine.url} controls autoPlay className="m-auto w-full max-w-md" />
  if (text?.path === entry.path) return <pre className="size-full overflow-auto whitespace-pre-wrap break-words rounded-md bg-well p-4 font-mono text-xs text-ink">{text.text}</pre>
  return (
    <div className="m-auto flex flex-col items-center gap-3 text-center">
      {hasPreview(entry) ? <FileThumb path={entry.path} name={entry.name} version={entry.etag} size={1024} className="h-[50dvh] w-[min(42rem,70vw)] bg-white" /> : <EntryIcon entry={entry} className="size-16" />}
      <p className="text-xs text-muted-foreground">{formatSize(entry.size)}</p>
      {opensInDocs(entry.name) && <Button onClick={onDocs}><Eye /> Open in Docs</Button>}
    </div>
  )
}

/** Quick Look: Space shows the selected file large; arrows move to the next file without closing; Space or Esc closes. */
export function QuickLook({ entry, onStep, onClose, onDocs }: { entry: StorageEntry; onStep: (step: 1 | -1) => void; onClose: () => void; onDocs: () => void }) {
  const keys = (e: KeyboardEvent) => {
    if (e.key === " ") { e.preventDefault(); onClose() }
    else if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); onStep(1) }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); onStep(-1) }
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex h-[min(52rem,90dvh)] flex-col gap-3 sm:max-w-5xl" onKeyDown={keys}>
        <DialogTitle className="flex items-center gap-2 pr-8"><EntryIcon entry={entry} /><span className="truncate">{entry.name}</span></DialogTitle>
        <DialogDescription className="sr-only">Quick Look preview. Arrow keys show the next or previous file.</DialogDescription>
        <div className="flex min-h-0 flex-1">{entry.type === "dir" ? <EntryIcon entry={entry} className="m-auto size-16" /> : <Body entry={entry} onDocs={onDocs} />}</div>
        {entry.type === "file" && <div className="flex justify-end"><Button variant="outline" size="sm" onClick={() => void downloadFile(entry).catch((e) => toast.error((e as Error).message))}><Download /> Download</Button></div>}
      </DialogContent>
    </Dialog>
  )
}
