import { useEffect, useRef } from "react"

/** A PDF in the browser's own viewer: page list, zoom, search, print and download come with it. Read-only. */
export default function PdfView({ blob, name }: { blob: Blob; name: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(blob.type === "application/pdf" ? blob : new Blob([blob], { type: "application/pdf" }))
    if (frame.current) frame.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [blob])
  return <iframe ref={frame} title={name} className="size-full rounded-md border-0 bg-well" data-testid="pdf-view" />
}
