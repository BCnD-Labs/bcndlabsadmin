import assert from "node:assert/strict"
import { test } from "node:test"
import { cleanPath, parseMultistatus } from "../server/providers/nextcloud.ts"

test("storage paths are normalised and can't climb out of the Nextcloud root", () => {
  assert.equal(cleanPath("Documents//notes.md"), "/Documents/notes.md")
  assert.equal(cleanPath("\\School\\./essay.docx"), "/School/essay.docx")
  assert.equal(cleanPath("/"), "/")
  assert.throws(() => cleanPath("/Documents/../../etc"), /above your Nextcloud root/)
  assert.throws(() => cleanPath(42), /Missing path/)
})

test("a PROPFIND multistatus becomes folders and files with quota", () => {
  const xml = `<?xml version="1.0"?>
<d:multistatus xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns">
 <d:response><d:href>/remote.php/dav/files/vincent/</d:href><d:propstat><d:prop>
  <d:resourcetype><d:collection/></d:resourcetype><d:getlastmodified>Mon, 02 Nov 2026 10:00:00 GMT</d:getlastmodified>
  <d:quota-used-bytes>1000</d:quota-used-bytes><d:quota-available-bytes>9000</d:quota-available-bytes></d:prop></d:propstat></d:response>
 <d:response><d:href>/remote.php/dav/files/vincent/School%20Work/</d:href><d:propstat><d:prop>
  <d:resourcetype><d:collection/></d:resourcetype><oc:size>2048</oc:size><d:getlastmodified>Mon, 02 Nov 2026 09:00:00 GMT</d:getlastmodified></d:prop></d:propstat></d:response>
 <d:response><d:href>/remote.php/dav/files/vincent/notes.md</d:href><d:propstat><d:prop>
  <d:resourcetype/><d:getcontentlength>12</d:getcontentlength><d:getcontenttype>text/markdown</d:getcontenttype>
  <d:getetag>&quot;abc&quot;</d:getetag><oc:fileid>77</oc:fileid><d:getlastmodified>Mon, 02 Nov 2026 08:00:00 GMT</d:getlastmodified></d:prop></d:propstat></d:response>
</d:multistatus>`
  const { entries, quota } = parseMultistatus(xml, "/remote.php/dav/files/vincent")
  assert.deepEqual(quota, { used: 1000, free: 9000 })
  const folder = entries.find((e) => e.name === "School Work")!
  assert.equal(folder.type, "dir")
  assert.equal(folder.path, "/School Work")
  assert.equal(folder.size, 2048)
  const file = entries.find((e) => e.name === "notes.md")!
  assert.deepEqual([file.type, file.size, file.mime, file.etag, file.fileId], ["file", 12, "text/markdown", "abc", "77"])
})

import { parseEditing, parseEditingUrl } from "../server/providers/nextcloud.ts"

const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
const listing = {
  ocs: { data: {
    editors: {
      text: { id: "text", name: "Text", mimetypes: ["text/markdown"], optionalMimetypes: ["text/plain"] },
      richdocuments: { id: "richdocuments", name: "Nextcloud Office", mimetypes: [DOCX, "application/vnd.oasis.opendocument.spreadsheet"], optionalMimetypes: ["application/msword"] },
    },
    creators: {
      textdocument: { id: "textdocument", editor: "text", name: "Text file", extension: ".md" },
      document: { id: "document", editor: "richdocuments", name: "Document", extension: ".docx" },
      sheet: { id: "sheet", editor: "richdocuments", name: "Spreadsheet", extension: ".ods" },
    },
  } },
}

test("the direct-editing listing says which office files open and which blanks can be made", () => {
  const info = parseEditing(listing)
  assert.equal(info.available, true)
  assert.deepEqual(info.extensions, ["doc", "docx", "ods"])
  assert.deepEqual(info.creators.map((c) => c.id), ["document", "sheet"])
})

test("no office editor, or an unreadable listing, means editing is not available", () => {
  assert.deepEqual(parseEditing({ ocs: { data: { editors: { text: { id: "text", mimetypes: ["text/markdown"] } }, creators: {} } } }), { available: false, extensions: [], creators: [] })
  assert.equal(parseEditing("nope").available, false)
  assert.equal(parseEditing(null).available, false)
})

test("only a web address from Nextcloud is accepted as the editor address", () => {
  assert.equal(parseEditingUrl({ ocs: { data: { url: "https://cloud.example/index.php/apps/files/directEditing/abc" } } }), "https://cloud.example/index.php/apps/files/directEditing/abc")
  assert.throws(() => parseEditingUrl({ ocs: { data: { url: "javascript:alert(1)" } } }), /editor address/)
  assert.throws(() => parseEditingUrl({}), /editor address/)
})

import { searchRequest } from "../server/providers/nextcloud.ts"

test("document search asks Nextcloud for matching names across every folder, newest first", () => {
  const xml = searchRequest("vincent", " Week <3> ", { documents: true, limit: 20 })
  assert.match(xml, /<d:href>\/files\/vincent<\/d:href><d:depth>infinity<\/d:depth>/)
  assert.match(xml, /<d:literal>%Week &lt;3&gt;%<\/d:literal>/)
  assert.match(xml, /<d:literal>%\.pptx<\/d:literal>/)
  assert.match(xml, /<d:literal>%\.pdf<\/d:literal>/)
  assert.match(xml, /<d:not><d:is-collection\/><\/d:not>/)
  assert.match(xml, /<d:getlastmodified\/><\/d:prop><d:descending\/>/)
  assert.match(xml, /<d:nresults>20<\/d:nresults>/)
  // An empty search over documents lists the latest changed ones; a plain search has no type filter.
  const recent = searchRequest("vincent", "", { documents: true })
  assert.doesNotMatch(recent, /<d:literal>%%<\/d:literal>/)
  assert.doesNotMatch(searchRequest("vincent", "essay"), /%\.docx/)
  assert.match(searchRequest("vincent", "essay", { limit: 5000 }), /<d:nresults>200<\/d:nresults>/)
})
