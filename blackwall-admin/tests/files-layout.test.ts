import assert from "node:assert/strict"
import { test } from "node:test"
import { canMoveInto, clickSelect, kindOf, nextSort, noSelection, sortEntries, stepSelect, toggleFavorite } from "../src/features/files/files-layout.ts"

const entry = (name: string, type: "file" | "dir", size: number, modified: string) => ({ name, path: `/${name}`, type, size, modified })
const items = [
  entry("week 10.pptx", "file", 300, "2026-11-03T00:00:00Z"),
  entry("Week 9.pptx", "file", 900, "2026-11-01T00:00:00Z"),
  entry("Readings", "dir", 0, "2026-10-01T00:00:00Z"),
  entry("essay.docx", "file", 100, "2026-11-05T00:00:00Z"),
  entry("Archive", "dir", 0, "2026-11-06T00:00:00Z"),
]

test("folders always list first; names sort like Finder (numbers in order, case ignored)", () => {
  assert.deepEqual(sortEntries(items, { key: "name", descending: false }).map((e) => e.name), ["Archive", "Readings", "essay.docx", "Week 9.pptx", "week 10.pptx"])
  assert.deepEqual(sortEntries(items, { key: "name", descending: true }).map((e) => e.name), ["Readings", "Archive", "week 10.pptx", "Week 9.pptx", "essay.docx"])
  assert.deepEqual(sortEntries(items, { key: "modified", descending: true }).map((e) => e.name), ["Archive", "Readings", "essay.docx", "week 10.pptx", "Week 9.pptx"])
  assert.deepEqual(sortEntries(items, { key: "size", descending: true }).map((e) => e.name), ["Archive", "Readings", "Week 9.pptx", "week 10.pptx", "essay.docx"])
  assert.deepEqual(sortEntries(items, { key: "kind", descending: false }).map((e) => e.name), ["Archive", "Readings", "Week 9.pptx", "week 10.pptx", "essay.docx"])
})

test("a new column sorts its natural way; clicking it again flips", () => {
  assert.deepEqual(nextSort({ key: "name", descending: false }, "modified"), { key: "modified", descending: true })
  assert.deepEqual(nextSort({ key: "modified", descending: true }, "name"), { key: "name", descending: false })
  assert.deepEqual(nextSort({ key: "name", descending: false }, "name"), { key: "name", descending: true })
})

test("kinds read as words, and favourites are kept once each without the top folder", () => {
  assert.equal(kindOf({ name: "Syllabus.PDF", type: "file" }), "PDF")
  assert.equal(kindOf({ name: "photo.heic", type: "file" }), "Image")
  assert.equal(kindOf({ name: "Readings", type: "dir" }), "Folder")
  assert.equal(kindOf({ name: "data.parquet", type: "file" }), "PARQUET")
  assert.deepEqual(toggleFavorite([], "/School"), ["/School"])
  assert.deepEqual(toggleFavorite(["/School"], "/School"), [])
  assert.deepEqual(toggleFavorite(["/School"], "/"), ["/School"])
})

test("selection: plain, ⌘ and Shift clicks and Shift-arrows behave like Finder", () => {
  const order = ["/a", "/b", "/c", "/d"]
  let s = clickSelect(order, noSelection, "/b", {})
  assert.deepEqual(s, { paths: ["/b"], anchor: "/b", lead: "/b" })
  s = clickSelect(order, s, "/d", { range: true })
  assert.deepEqual(s.paths, ["/b", "/c", "/d"])
  s = clickSelect(order, s, "/c", { toggle: true })
  assert.deepEqual(s.paths, ["/b", "/d"])
  s = clickSelect(order, s, "/a", { toggle: true })
  assert.deepEqual(s.paths, ["/b", "/d", "/a"])
  // Shift-click with no anchor yet acts as a plain click.
  assert.deepEqual(clickSelect(order, noSelection, "/c", { range: true }).paths, ["/c"])
  s = stepSelect(order, clickSelect(order, noSelection, "/b", {}), 1, true)
  assert.deepEqual(s.paths, ["/b", "/c"])
  s = stepSelect(order, s, -2, true)
  assert.deepEqual(s.paths, ["/a", "/b"])
  assert.deepEqual(stepSelect(order, s, 10, false).paths, ["/d"])
  assert.deepEqual(stepSelect(order, noSelection, -1, false).paths, ["/d"])
})

test("moving: never into the folder it's already in, into itself or into its own subfolder", () => {
  assert.equal(canMoveInto("/School/a.pdf", "/Archive"), true)
  assert.equal(canMoveInto("/School/a.pdf", "/School"), false)
  assert.equal(canMoveInto("/top.pdf", "/"), false)
  assert.equal(canMoveInto("/School", "/School"), false)
  assert.equal(canMoveInto("/School", "/School/Readings"), false)
  assert.equal(canMoveInto("/School", "/Schoolwork"), true)
})
