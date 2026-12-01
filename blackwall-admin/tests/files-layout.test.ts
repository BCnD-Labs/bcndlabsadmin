import assert from "node:assert/strict"
import { test } from "node:test"
import { kindOf, nextSort, sortEntries, toggleFavorite } from "../src/features/files/files-layout.ts"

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
