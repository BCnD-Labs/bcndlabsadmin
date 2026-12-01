import type { LucideIcon } from "lucide-react"
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from "@/components/ui/context-menu"
import { DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"

/** One thing you can do to the selected files, described once and shown in the ⋯ menu, the right-click menu or the preview pane's More menu. */
export type FileAction =
  | { label: string; icon: LucideIcon; run: () => void; danger?: boolean }
  | { label: string; icon: LucideIcon; href: string }
  | { separator: true }
  | { heading: string }

/** Menus normally hand focus back to what opened them when they close; not when "Rename" just put the cursor in a name field. */
export const keepFieldFocus = (event: Event) => {
  if (document.activeElement instanceof HTMLInputElement) event.preventDefault()
}

const kit = {
  dropdown: { Item: DropdownMenuItem, Separator: DropdownMenuSeparator, Label: DropdownMenuLabel },
  context: { Item: ContextMenuItem, Separator: ContextMenuSeparator, Label: ContextMenuLabel },
}

export function ActionItems({ actions, menu }: { actions: FileAction[]; menu: keyof typeof kit }) {
  const { Item, Separator, Label } = kit[menu]
  return actions.map((a, i) => {
    if ("separator" in a) return <Separator key={i} />
    if ("heading" in a) return <Label key={i} className="truncate">{a.heading}</Label>
    const Icon = a.icon
    if ("href" in a) return <Item key={i} asChild><a href={a.href} target="_blank" rel="noreferrer"><Icon /> {a.label}</a></Item>
    return <Item key={i} variant={a.danger ? "destructive" : "default"} onSelect={a.run}><Icon /> {a.label}</Item>
  })
}
