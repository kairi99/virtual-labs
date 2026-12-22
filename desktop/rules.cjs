// Pure rules of the desktop app (no Electron), tested by the hub's tests/desktop.test.ts.
const path = require('node:path')

const parse = (url) => { try { return new URL(url) } catch { return null } }

// `rel` (still percent-encoded) inside `root`, or null when it cannot be decoded or leaves the folder.
function inside(root, rel) {
  let decoded
  try { decoded = decodeURIComponent(rel) } catch { return null }
  if (decoded.includes('\0')) return null
  const base = path.resolve(root)
  const file = path.resolve(base, `./${decoded}`)
  return file.startsWith(base + path.sep) ? file : null
}

const isAppUrl = (url) => { const u = parse(url); return u?.protocol === 'app:' && u.host === 'vlabs' }
const isExternalUrl = (url) => parse(url)?.protocol === 'https:'

/** The printed lab guides: the only pages that get Chromium's PDF viewer. */
const isGuideUrl = (url) => isAppUrl(url) && /^\/guides\/[\w-]+\.pdf$/.test(new URL(url).pathname)

/** app://vlabs/... to a file of the site: folders give their index.html; query and hash are ignored. */
function resolveSitePath(root, url) {
  if (!isAppUrl(url)) return null
  const p = new URL(url).pathname
  const file = inside(root, p.endsWith('/') ? `${p}index.html` : p)
  return file && { file }
}

/** A jsdelivr URL with a pinned version to the bundled copy (vendor/<name>@<version>/...), or null. */
function resolveVendorPath(root, url) {
  const u = parse(url)
  if (u?.protocol !== 'https:' || u.host !== 'cdn.jsdelivr.net') return null
  const m = /^\/npm\/([a-z0-9][\w.-]*@\d+\.\d+\.\d+)\/(.+)$/.exec(u.pathname)
  return m && inside(path.join(root, m[1]), m[2])
}

const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', ico: 'image/x-icon', webp: 'image/webp',
  wasm: 'application/wasm', pdf: 'application/pdf', woff: 'font/woff', woff2: 'font/woff2', ttf: 'font/ttf',
}
const mimeType = (file) => TYPES[path.extname(file).slice(1).toLowerCase()] ?? 'application/octet-stream'

module.exports = { isAppUrl, isGuideUrl, isExternalUrl, resolveSitePath, resolveVendorPath, mimeType }
