import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { isAppUrl, isExternalUrl, isGuideUrl, mimeType, resolveSitePath, resolveVendorPath } from '../desktop/rules.cjs'

const root = resolve('/opt/site')
const at = (url: string) => resolveSitePath(root, url)

describe('desktop: app:// address to file', () => {
  it('maps folders to index.html and ignores the query and hash', () => {
    expect(at('app://vlabs/')).toEqual({ file: join(root, 'index.html') })
    expect(at('app://vlabs/atomic/x-ray/?exp=bragg&lang=es#x')).toEqual({ file: join(root, 'atomic', 'x-ray', 'index.html') })
    expect(at('app://vlabs/mechanics/assets/a%20b.js')).toEqual({ file: join(root, 'mechanics', 'assets', 'a b.js') })
  })
  it('refuses everything that leaves the folder', () => {
    for (const url of [
      'app://vlabs/..%2f..%2fetc/passwd', 'app://vlabs/a/%2e%2e%2f%2e%2e%2f%2e%2e%2fetc', 'app://vlabs/..%2fsite-secret/x',
      'app://vlabs/%00', 'app://vlabs/%E0%A4%A', 'app://other/index.html', 'file:///etc/passwd', 'https://vlabs/index.html', 'nonsense',
    ]) expect(at(url), url).toBeNull()
    // the URL parser already folds plain and %2e dot segments inside the root
    expect(at('app://vlabs/../../etc/passwd')).toEqual({ file: join(root, 'etc', 'passwd') })
  })
  it('serves the MIME types that modules, fetch and WebAssembly need', () => {
    expect(mimeType('a/index.html')).toBe('text/html; charset=utf-8')
    for (const f of ['a.js', 'a.mjs']) expect(mimeType(f)).toBe('text/javascript; charset=utf-8')
    expect(mimeType('a.CSS')).toBe('text/css; charset=utf-8')
    expect(mimeType('a.json')).toBe('application/json; charset=utf-8')
    expect(mimeType('a.svg')).toBe('image/svg+xml')
    expect(mimeType('guides/a.pdf')).toBe('application/pdf')
    expect(mimeType('a.wasm')).toBe('application/wasm')
    expect(mimeType('a.woff2')).toBe('font/woff2')
    expect(mimeType('a.f64')).toBe('application/octet-stream')
  })
})

describe('desktop: link rules', () => {
  it('keeps only its own pages inside the app', () => {
    expect(isAppUrl('app://vlabs/atomic/')).toBe(true)
    for (const u of ['app://other/', 'https://vlabs/', 'file:///x', 'about:blank', 'x']) expect(isAppUrl(u)).toBe(false)
  })
  it('opens only https links in the system browser', () => {
    expect(isExternalUrl('https://github.com/kairi99/virtual-labs/issues')).toBe(true)
    for (const u of ['http://a.b/', 'file:///x', 'javascript:alert(1)', 'mailto:a@b', 'app://vlabs/', 'x']) expect(isExternalUrl(u), u).toBe(false)
  })
  it('gives the PDF viewer to the printed guides only', () => {
    expect(isGuideUrl('app://vlabs/guides/guia-mruv.pdf')).toBe(true)
    for (const u of ['app://vlabs/guides/', 'app://vlabs/mechanics/mruv/', 'app://vlabs/x.pdf', 'app://other/guides/a.pdf', 'https://vlabs/guides/a.pdf']) expect(isGuideUrl(u), u).toBe(false)
  })
  it('maps a pinned CDN package to the bundled copy, and nothing else', () => {
    const v = resolve('/opt/vendor')
    expect(resolveVendorPath(v, 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js')).toBe(join(v, 'three@0.170.0', 'build', 'three.module.js'))
    for (const u of [
      'https://cdn.jsdelivr.net/npm/three/build/three.module.js', 'https://cdn.jsdelivr.net/npm/three@0.170.0/..%2f..%2fx',
      'https://example.com/npm/three@0.170.0/a.js', 'http://cdn.jsdelivr.net/npm/three@0.170.0/a.js',
    ]) expect(resolveVendorPath(v, u), u).toBeNull()
  })
})
