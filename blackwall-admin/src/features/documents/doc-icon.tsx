import { FileSpreadsheet, FileText, FileType, Presentation, type LucideIcon } from "lucide-react"
import { extensionOf } from "./editing"

/** Each kind of document gets its own icon and colour, the way Office does, so a list of files reads at a glance. */
export const KINDS: Record<string, { icon: LucideIcon; color: string; label: string }> = {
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
