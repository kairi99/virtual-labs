import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { labs } from '../src/labs.ts'
import { labPageHtml } from '../scripts/pages.ts'
import { buildKey, isExcluded, neededAssets, planAssembly, resolveBaseDir, setHomeMeta } from '../scripts/plan.ts'

const base = join('/src'), dist = join('/hub', 'dist')
const steps = planAssembly(labs, base, dist)
const by = (repo: string) => steps.find((s) => s.repo === repo)!

describe('planAssembly', () => {
  it('makes one step per source site', () => {
    expect(steps.map((s) => s.repo)).toEqual(['mecanica-labs', 'parametricResonance', 'AtomicSimulation', 'photoelectric-sim', 'mecanica-labs', 'mecanica-labs'])
  })
  it('copies mecanica-labs into the lab folder without its index.html', () => {
    const s = by('mecanica-labs')
    expect(s.from).toBe(join('/src', 'mecanica-labs', 'dist'))
    expect(s.to).toBe(join(dist, 'mechanics'))
    expect(s.exclude).toEqual(['index.html', 'gravitational-waves', 'gw', 'pfund', 'malus', 'fresnel'])
    expect(s.expect).toEqual(['mruv', 'parabolico', 'segunda-ley', 'rozamiento', 'pendulum-incline'].map((x) => join(dist, 'mechanics', x, 'index.html')))
  })
  it('keeps the detector out of /mechanics/ and feeds /gravitation/ from the same build', () => {
    const m = steps[0]!, g = steps[4]!
    expect(m.exclude).toEqual(expect.arrayContaining(['gravitational-waves', 'gw']))
    expect(isExcluded('gravitational-waves', m.exclude, m.include)).toBe(true)
    expect(isExcluded('mruv', m.exclude, m.include)).toBe(false)
    expect(g.repo).toBe('mecanica-labs')
    expect(g.to).toBe(join(dist, 'gravitation'))
    expect(g.from).toBe(m.from)
    expect(g.expect).toEqual([join(dist, 'gravitation', 'gravitational-waves', 'index.html')])
    expect(g.home).toEqual([])
    for (const n of ['gravitational-waves', 'gw', 'assets', 'favicon.svg']) expect(isExcluded(n, g.exclude, g.include)).toBe(false)
    for (const n of ['mruv', 'rozamiento', 'index.html']) expect(isExcluded(n, g.exclude, g.include)).toBe(true)
    expect(buildKey(g)).toBe(buildKey(m))
    expect(buildKey(by('photoelectric-sim'))).not.toBe(buildKey(m))
  })
  it('keeps the optics experiments out of /mechanics/ and feeds /optics/ from the same build', () => {
    const m = steps[0]!, o = steps[5]!
    for (const n of ['pfund', 'malus', 'fresnel']) expect(isExcluded(n, m.exclude, m.include)).toBe(true)
    expect(o.repo).toBe('mecanica-labs')
    expect(o.to).toBe(join(dist, 'optics'))
    expect(o.from).toBe(m.from)
    expect(o.expect).toEqual(['pfund', 'malus', 'fresnel'].map((x) => join(dist, 'optics', x, 'index.html')))
    expect(o.home).toEqual([])
    for (const n of ['pfund', 'malus', 'fresnel', 'assets', 'favicon.svg']) expect(isExcluded(n, o.exclude, o.include)).toBe(false)
    for (const n of ['mruv', 'gravitational-waves', 'gw', 'index.html']) expect(isExcluded(n, o.exclude, o.include)).toBe(true)
    expect(buildKey(o)).toBe(buildKey(m))
  })
  it('copies the plain-JS simulator without tests, dev, tools and README', () => {
    const s = by('parametricResonance')
    expect(s.command).toBeNull()
    expect(s.from).toBe(join('/src', 'parametricResonance', 'simulator'))
    expect(s.to).toBe(join(dist, 'mechanics', 'parametric-resonance'))
    expect(s.exclude).toEqual(['tests', 'dev', 'tools', 'README.md'])
  })
  it('maps the Vite apps and builds them in the right folder', () => {
    const a = by('AtomicSimulation')
    expect(a.buildCwd).toBe(join('/src', 'AtomicSimulation', 'web'))
    expect(a.from).toBe(join('/src', 'AtomicSimulation', 'web', 'dist'))
    expect(a.to).toBe(join(dist, 'atomic', 'x-ray'))
    const p = by('photoelectric-sim')
    expect(p.from).toBe(join('/src', 'photoelectric-sim', 'dist'))
    expect(p.to).toBe(join(dist, 'atomic', 'photoelectric'))
  })
  it('builds and copies the shared X-ray app once', () => {
    const a = steps.filter((s) => s.repo === 'AtomicSimulation')
    expect(a.length).toBe(1)
    expect(a[0]!.expect).toEqual([join(dist, 'atomic', 'x-ray', 'index.html')])
    expect(a[0]!.home).toEqual(a[0]!.expect)
  })
  it('never lets a source target the hub assets or the lab pages', () => {
    for (const s of steps) {
      expect(s.to).not.toBe(dist)
      expect(s.to.startsWith(join(dist, 'hub-assets'))).toBe(false)
    }
  })
  it('rejects a ready experiment without a source', () => {
    const bad = [{ ...labs[0]!, experiments: [{ ...labs[0]!.experiments[0]!, source: undefined }] }]
    expect(() => planAssembly(bad, base, dist)).toThrow(/no source/)
  })
})

describe('home link', () => {
  it('rewrites only the three single-experiment sources', () => {
    expect(by('mecanica-labs').home).toEqual([])
    expect(by('parametricResonance').home).toEqual([join(dist, 'mechanics', 'parametric-resonance', 'index.html')])
    expect(by('AtomicSimulation').home).toEqual([join(dist, 'atomic', 'x-ray', 'index.html')])
    expect(by('photoelectric-sim').home).toEqual([join(dist, 'atomic', 'photoelectric', 'index.html')])
  })
  it('sets the meta content', () => {
    const h = '<head><meta charset="utf-8">\n<meta name="vlabs-home" content=""></head>'
    expect(setHomeMeta(h)).toBe('<head><meta charset="utf-8">\n<meta name="vlabs-home" content="../"></head>')
    expect(setHomeMeta('<meta name="vlabs-home" content="x">')).toContain('content="../"')
  })
  it('fails when the tag is missing', () => {
    expect(() => setHomeMeta('<head></head>')).toThrow(/vlabs-home/)
  })
})

describe('isExcluded', () => {
  it('matches top-level names and what is inside them', () => {
    expect(isExcluded('tests', ['tests'])).toBe(true)
    expect(isExcluded(join('tests', 'a.js'), ['tests'])).toBe(true)
    expect(isExcluded(join('js', 'tests'), ['tests'])).toBe(false)
    expect(isExcluded('', ['tests'])).toBe(false)
  })
})

describe('resolveBaseDir', () => {
  it('uses --base, then SOURCES_DIR, then the hub parent', () => {
    expect(resolveBaseDir(['--base', '/a'], { SOURCES_DIR: '/b' }, '/x/hub')).toBe('/a')
    expect(resolveBaseDir(['--base=/a'], {}, '/x/hub')).toBe('/a')
    expect(resolveBaseDir([], { SOURCES_DIR: '/b' }, '/x/hub')).toBe('/b')
    expect(resolveBaseDir([], {}, '/x/hub')).toBe(join('/x'))
    expect(() => resolveBaseDir(['--base'], {}, '/x/hub')).toThrow()
  })
})

describe('labPageHtml', () => {
  it('marks the lab and uses the shared entry', () => {
    const h = labPageHtml(labs[1]!)
    expect(h).toContain('data-lab="atomic"')
    expect(h).toContain('/src/main.ts')
    expect(h).toContain('<a href="x-ray/?exp=bragg">')
    expect(h).toContain('<a href="x-ray/?exp=xrf">')
    // static text is Spanish, so English never flashes before the script runs
    expect(h).toContain('<html lang="es">')
    expect(h).toContain(`<title>${labs[1]!.title.es} · Laboratorio Virtual de Física</title>`)
    expect(h).not.toContain(labs[1]!.title.en)
  })
})

describe('neededAssets', () => {
  it('keeps what the pages load, directly, through other scripts or lazily, and nothing else', () => {
    const files: Record<string, string> = { 'a-1.js': 'import"./b-2.js";import("./c-3.js")', 'b-2.js': '', 'c-3.js': 'x("d-4.css")', 'd-4.css': 'url(e-5.svg)', 'e-5.svg': '', 'z-9.js': 'import"./b-2.js"' }
    const got = neededAssets(['<script src="../assets/a-1.js"></script>'], Object.keys(files), (n) => files[n]!)
    expect([...got].sort()).toEqual(['a-1.js', 'b-2.js', 'c-3.js', 'd-4.css', 'e-5.svg'])
  })
})
