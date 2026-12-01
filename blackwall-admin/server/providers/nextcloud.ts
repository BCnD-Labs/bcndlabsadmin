import type { StoredConnection } from "../store.ts"
import type { EditingCreator, EditingInfo, StorageEntry } from "../../shared/storage.ts"
import { ProviderError, fmtCount, need } from "../http.ts"
import type { TestResult } from "./index.ts"

/**
 * Nextcloud files over WebDAV, Nextcloud's standard file API, with an app password
 * (Personal settings → Security → Devices & sessions). Paths are always relative
 * to the user's root and are normalised so they can't climb out of it.
 */
export type { StorageEntry }

export function cleanPath(raw: unknown): string {
  if (typeof raw !== "string") throw new ProviderError("Missing path", 400)
  const parts: string[] = []
  for (const seg of raw.replace(/\\/g, "/").split("/")) {
    if (!seg || seg === ".") continue
    if (seg === "..") throw new ProviderError("Paths can't go above your Nextcloud root", 400)
    if (/[\u0000-\u001f]/.test(seg)) throw new ProviderError("That name has control characters", 400)
    parts.push(seg)
  }
  return "/" + parts.join("/")
}

const enc = (p: string) => p.split("/").map(encodeURIComponent).join("/")

export function davBase(c: StoredConnection) {
  const url = need(c.config.url, "Nextcloud address").replace(/\/+$/, "")
  const user = need(c.config.username, "Username")
  const pass = need(c.secrets.appPassword, "App password")
  return { url, user, root: `${url}/remote.php/dav/files/${encodeURIComponent(user)}`, auth: `Basic ${Buffer.from(`${user}:${pass}`).toString("base64")}` }
}

export async function dav(c: StoredConnection, method: string, path: string, init: { headers?: Record<string, string>; body?: RequestInit["body"]; timeout?: number; duplex?: "half" } = {}) {
  const b = davBase(c)
  let res: Response
  try {
    res = await fetch(b.root + enc(path), { method, body: init.body, headers: { Authorization: b.auth, ...init.headers }, signal: AbortSignal.timeout(init.timeout ?? 30_000), ...(init.duplex ? { duplex: init.duplex } : {}) } as RequestInit)
  } catch (e) {
    throw new ProviderError(`Nextcloud isn't reachable: ${(e as Error).message}`)
  }
  return checked(res)
}

function checked(res: Response) {
  if (res.status === 401) throw new ProviderError("Nextcloud rejected the app password. Create a new one in Personal settings → Security.", 401)
  if (res.status === 404) throw new ProviderError("That file or folder doesn't exist anymore", 404)
  if (res.status === 412) throw new ProviderError("The file changed in Nextcloud since you opened it. Reload it before saving.", 409)
  if (res.status === 507) throw new ProviderError("Nextcloud is out of space (quota reached)", 507)
  if (!res.ok && res.status !== 207) throw new ProviderError(`Nextcloud answered HTTP ${res.status}`, res.status >= 500 ? 502 : res.status)
  return res
}

/** A request to a Nextcloud address outside the user's file root (search, previews), with the same sign-in and errors. */
async function nextcloudFetch(c: StoredConnection, path: string, init: { method?: string; headers?: Record<string, string>; body?: string } = {}) {
  const b = davBase(c)
  try {
    return checked(await fetch(b.url + path, { method: init.method ?? "GET", body: init.body, headers: { Authorization: b.auth, ...init.headers }, signal: AbortSignal.timeout(30_000) }))
  } catch (e) {
    throw e instanceof ProviderError ? e : new ProviderError(`Nextcloud isn't reachable: ${(e as Error).message}`)
  }
}

const PROPS = `<?xml version="1.0"?>
<d:propfind xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns" xmlns:nc="http://nextcloud.org/ns">
  <d:prop><d:getlastmodified/><d:getcontentlength/><d:getcontenttype/><d:resourcetype/><d:getetag/><oc:fileid/><oc:size/><d:quota-used-bytes/><d:quota-available-bytes/></d:prop>
</d:propfind>`

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<(?:[\\w-]+:)?${name}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`, "i"))
  return m?.[1]?.trim()
}
const decodeXml = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&")

/** Parse a PROPFIND multistatus into entries (namespace prefixes vary by server). */
export function parseMultistatus(xml: string, rootPath: string): { entries: StorageEntry[]; quota?: { used: number; free: number } } {
  const blocks = xml.match(/<(?:[\w-]+:)?response(?:\s[^>]*)?>[\s\S]*?<\/(?:[\w-]+:)?response>/gi) ?? []
  const entries: StorageEntry[] = []
  let quota: { used: number; free: number } | undefined
  for (const block of blocks) {
    const href = decodeURIComponent(decodeXml(tag(block, "href") ?? ""))
    const i = href.indexOf(rootPath)
    if (i < 0) continue
    const rel = href.slice(i + rootPath.length).replace(/\/+$/, "") || "/"
    const dir = /<(?:[\w-]+:)?collection\s*\/?>/i.test(tag(block, "resourcetype") ?? "")
    const size = Number(tag(block, "getcontentlength") ?? tag(block, "size") ?? 0) || 0
    if (rel === "/") {
      const used = Number(tag(block, "quota-used-bytes")), free = Number(tag(block, "quota-available-bytes"))
      if (Number.isFinite(used) && Number.isFinite(free)) quota = { used, free }
    }
    entries.push({
      name: rel === "/" ? "" : rel.split("/").at(-1)!,
      path: rel,
      type: dir ? "dir" : "file",
      size: dir ? Number(tag(block, "size") ?? 0) || 0 : size,
      modified: new Date(tag(block, "getlastmodified") ?? 0).toISOString(),
      mime: dir ? undefined : tag(block, "getcontenttype"),
      etag: tag(block, "getetag")?.replace(/&quot;|"/g, ""),
      fileId: tag(block, "fileid"),
    })
  }
  return { entries, quota }
}

export async function listFolder(c: StoredConnection, path: string) {
  const res = await dav(c, "PROPFIND", path, { headers: { Depth: "1", "Content-Type": "application/xml" }, body: PROPS })
  const { user } = davBase(c)
  const { entries, quota } = parseMultistatus(await res.text(), `/remote.php/dav/files/${user}`)
  const self = entries.find((e) => e.path === path)
  return { path, entries: entries.filter((e) => e.path !== path).sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, undefined, { numeric: true }) : a.type === "dir" ? -1 : 1)), quota, self }
}

/** File types the Docs app opens, for finding documents by name across all folders. */
export const DOCUMENT_EXTENSIONS = ["docx", "xlsx", "pptx", "doc", "xls", "ppt", "odt", "ods", "odp", "rtf", "pdf"]
const xmlText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/**
 * A WebDAV SEARCH (Nextcloud's file search) for names containing `query`, newest first. With `documents`, only files the
 * Docs app opens; an empty query then lists the documents changed most recently.
 */
export function searchRequest(user: string, query: string, { documents = false, limit = 50 } = {}) {
  const like = (pattern: string) => `<d:like><d:prop><d:displayname/></d:prop><d:literal>${xmlText(pattern)}</d:literal></d:like>`
  // Typed % and _ act as wildcards (Nextcloud passes the pattern to SQL LIKE); that only ever widens a name search.
  const typed = query.trim() ? like(`%${query.trim()}%`) : ""
  const kinds = documents ? `<d:or>${DOCUMENT_EXTENSIONS.map((ext) => like(`%.${ext}`)).join("")}</d:or>` : ""
  const files = `<d:not><d:is-collection/></d:not>`
  const where = [typed, kinds, files].filter(Boolean)
  return `<?xml version="1.0" encoding="UTF-8"?>
<d:searchrequest xmlns:d="DAV:" xmlns:oc="http://owncloud.org/ns" xmlns:nc="http://nextcloud.org/ns">
 <d:basicsearch>
  <d:select><d:prop><d:getlastmodified/><d:getcontentlength/><d:getcontenttype/><d:resourcetype/><d:getetag/><oc:fileid/><oc:size/></d:prop></d:select>
  <d:from><d:scope><d:href>/files/${xmlText(user)}</d:href><d:depth>infinity</d:depth></d:scope></d:from>
  <d:where>${where.length > 1 ? `<d:and>${where.join("")}</d:and>` : where[0]}</d:where>
  <d:orderby><d:order><d:prop><d:getlastmodified/></d:prop><d:descending/></d:order></d:orderby>
  <d:limit><d:nresults>${Math.min(Math.max(1, limit), 200)}</d:nresults></d:limit>
 </d:basicsearch>
</d:searchrequest>`
}

export async function searchFiles(c: StoredConnection, query: string, options: { documents?: boolean; limit?: number } = {}) {
  const { user } = davBase(c)
  const res = await nextcloudFetch(c, "/remote.php/dav/", { method: "SEARCH", headers: { "Content-Type": "text/xml; charset=utf-8" }, body: searchRequest(user, query, options) })
  return { query, entries: parseMultistatus(await res.text(), `/remote.php/dav/files/${user}`).entries.filter((e) => e.type === "file" && e.path !== "/") }
}

/** Nextcloud's preview picture of a file (a page or slide for documents), or null when it has none for this kind of file. */
export async function filePreview(c: StoredConnection, path: string, size: number) {
  const px = String(Math.min(Math.max(Math.round(size) || 256, 32), 1024))
  const res = await nextcloudFetch(c, `/index.php/core/preview.png?${new URLSearchParams({ file: path, x: px, y: px, a: "1", forceIcon: "0" })}`).catch((e) => {
    if (e instanceof ProviderError && e.status === 404) return null
    throw e
  })
  if (!res || !(res.headers.get("content-type") ?? "").startsWith("image/")) return null
  return { type: res.headers.get("content-type")!, data: Buffer.from(await res.arrayBuffer()) }
}

export async function testNextcloud(c: StoredConnection): Promise<TestResult> {
  const { user, url } = davBase(c)
  const { entries, quota } = await listFolder(c, "/")
  const gb = (n: number) => `${(n / 1024 ** 3).toFixed(1)} GB`
  return {
    status: "ok",
    account: `${user} on ${url.replace(/^https?:\/\//, "")}`,
    summary: [
      { label: "Top-level items", value: fmtCount(entries.length) },
      ...(quota ? [{ label: "Used", value: quota.free >= 0 ? `${gb(quota.used)} of ${gb(quota.used + quota.free)}` : gb(quota.used) }] : []),
    ],
  }
}

// --- Office editing (Nextcloud "direct editing", served by Collabora through Nextcloud's Office app) ---------------

/** The office formats the Docs editor offers, by the MIME type Nextcloud lists for its editors. */
const OFFICE_MIME: Record<string, string> = {
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "application/vnd.oasis.opendocument.text": "odt",
  "application/vnd.oasis.opendocument.spreadsheet": "ods",
  "application/vnd.oasis.opendocument.presentation": "odp",
  "application/msword": "doc",
  "application/vnd.ms-excel": "xls",
  "application/vnd.ms-powerpoint": "ppt",
  "application/rtf": "rtf",
}
const CREATABLE = new Set(["docx", "xlsx", "pptx", "odt", "ods", "odp"])

export type { EditingCreator, EditingInfo }

const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v)

/** Reads Nextcloud's directEditing listing (`ocs.data.editors` and `ocs.data.creators`) into what Blackwall needs. Unknown shapes mean "not available". */
export function parseEditing(body: unknown): EditingInfo {
  const data = isRecord(body) && isRecord(body.ocs) && isRecord(body.ocs.data) ? body.ocs.data : {}
  const extensions = new Set<string>()
  const editorIds = new Set<string>()
  for (const editor of Object.values(isRecord(data.editors) ? data.editors : {})) {
    if (!isRecord(editor) || typeof editor.id !== "string") continue
    const mimes = [...(Array.isArray(editor.mimetypes) ? editor.mimetypes : []), ...(Array.isArray(editor.optionalMimetypes) ? editor.optionalMimetypes : [])]
    const found = mimes.map((m) => (typeof m === "string" ? OFFICE_MIME[m] : undefined)).filter((e): e is string => !!e)
    if (!found.length) continue
    editorIds.add(editor.id)
    for (const e of found) extensions.add(e)
  }
  const creators: EditingCreator[] = []
  for (const creator of Object.values(isRecord(data.creators) ? data.creators : {})) {
    if (!isRecord(creator) || typeof creator.id !== "string" || typeof creator.editor !== "string" || typeof creator.name !== "string" || typeof creator.extension !== "string") continue
    const extension = creator.extension.replace(/^\./, "").toLowerCase()
    if (editorIds.has(creator.editor) && CREATABLE.has(extension)) creators.push({ id: creator.id, editor: creator.editor, name: creator.name, extension })
  }
  return { available: extensions.size > 0, extensions: [...extensions].sort(), creators }
}

/** The one-time editor address in a directEditing open/create answer. Only web addresses are passed on. */
export function parseEditingUrl(body: unknown): string {
  const url = isRecord(body) && isRecord(body.ocs) && isRecord(body.ocs.data) ? body.ocs.data.url : undefined
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) throw new ProviderError("Nextcloud didn't return an editor address.", 502)
  return url
}

async function directEditing(c: StoredConnection, method: "GET" | "POST", sub: string, params: Record<string, string> = {}): Promise<unknown> {
  const b = davBase(c)
  const query = new URLSearchParams({ format: "json", ...params })
  let res: Response
  try {
    res = await fetch(`${b.url}/ocs/v2.php/apps/files/api/v1/directEditing${sub}?${query}`, { method, headers: { Authorization: b.auth, "OCS-APIRequest": "true", Accept: "application/json" }, signal: AbortSignal.timeout(30_000) })
  } catch (e) {
    throw new ProviderError(`Nextcloud isn't reachable: ${(e as Error).message}`)
  }
  if (res.status === 401) throw new ProviderError("Nextcloud rejected the app password. Create a new one in Personal settings → Security.", 401)
  if (res.status === 500) throw new ProviderError("Editing isn't set up in Nextcloud yet. Install the Nextcloud Office app and connect it to Collabora (see docs/mikoshi/COLLABORA.md).", 409)
  if (res.status === 403) throw new ProviderError("Nextcloud wouldn't open that file for editing.", 403)
  if (!res.ok) throw new ProviderError(`Nextcloud answered HTTP ${res.status}`, res.status >= 500 ? 502 : res.status)
  try {
    return await res.json()
  } catch {
    throw new ProviderError("Nextcloud sent an answer Blackwall couldn't read.", 502)
  }
}

/** What Nextcloud can edit. An older Nextcloud, or one without the Office app, answers with nothing usable: not available. */
export async function editingInfo(c: StoredConnection): Promise<EditingInfo> {
  try {
    return parseEditing(await directEditing(c, "GET", ""))
  } catch (e) {
    if (e instanceof ProviderError && e.status === 409) return { available: false, extensions: [], creators: [] }
    throw e
  }
}

/** A one-time address that shows the file in Nextcloud's office editor. It works without signing in, and only once, so ask just before showing it. */
export async function openForEditing(c: StoredConnection, path: string): Promise<string> {
  return parseEditingUrl(await directEditing(c, "POST", "/open", { path }))
}

/** Creates a blank document and returns the same kind of address as `openForEditing`. */
export async function createForEditing(c: StoredConnection, path: string, creator: EditingCreator): Promise<string> {
  return parseEditingUrl(await directEditing(c, "POST", "/create", { path, editorId: creator.editor, creatorId: creator.id }))
}
