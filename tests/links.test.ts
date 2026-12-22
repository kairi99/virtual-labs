import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { labs, readyCount } from '../src/labs.ts'
import { chooserHref, DOWNLOADS, experimentHref, guideGroups, guideHref, labCardLinks, labHref, parseParams, stripParams } from '../src/links.ts'

describe('links', () => {
  it('are relative, end with a slash and carry the language', () => {
    expect(labHref(labs[0]!, 'en')).toBe('mechanics/?lang=en')
    expect(experimentHref(labs[0]!.experiments[0]!, 'es')).toBe('mruv/?lang=es')
    expect(chooserHref('es')).toBe('../?lang=es')
  })
  it('never start with a slash or a scheme, and the path ends with a slash', () => {
    for (const lang of ['en', 'es'] as const) {
      const hrefs = [chooserHref(lang), ...labs.flatMap((l) => [labHref(l, lang), ...l.experiments.map((x) => experimentHref(x, lang))])]
      for (const h of hrefs) {
        expect(h).not.toMatch(/^(\/|[a-z]+:)/)
        expect(h.split('?')[0]).toMatch(/\/$/)
        expect(new URLSearchParams(h.slice(h.indexOf('?'))).get('lang')).toBe(lang)
      }
    }
  })
  it('carry the theme only when it is explicit', () => {
    const x = labs[0]!.experiments[0]!
    expect(experimentHref(x, 'es', 'auto')).toBe('mruv/?lang=es')
    expect(experimentHref(x, 'en', 'dark')).toBe('mruv/?lang=en&theme=dark')
    expect(experimentHref(x, 'es', 'light')).toBe('mruv/?lang=es&theme=light')
  })
  it('gives a chooser card one title link, one link per open experiment and one action link', () => {
    for (const lab of labs) {
      const c = labCardLinks(lab, 'es', 'dark')
      expect(c.experiments.length).toBe(readyCount(lab))
      expect(c.title).toBe(c.action)
      for (const e of c.experiments) expect(e.href).toMatch(/^[a-z-]+\/[a-z-]+\/\?(exp=[a-z]+&)?lang=es&theme=dark$/)
    }
    expect(labCardLinks(labs[1]!, 'en').experiments.map((e) => e.href)).toEqual([
      'atomic/x-ray/?exp=bragg&lang=en', 'atomic/x-ray/?exp=attenuation&lang=en', 'atomic/x-ray/?exp=xrf&lang=en', 'atomic/photoelectric/?lang=en',
    ])
  })
  it('opens one experiment of a shared app through its query', () => {
    expect(labs[1]!.experiments.map((x) => experimentHref(x, 'es', 'dark'))).toEqual([
      'x-ray/?exp=bragg&lang=es&theme=dark', 'x-ray/?exp=attenuation&lang=es&theme=dark', 'x-ray/?exp=xrf&lang=es&theme=dark', 'photoelectric/?lang=es&theme=dark',
    ])
  })
  it('links the version-free release files that the desktop workflow publishes', () => {
    const workflow = readFileSync('.github/workflows/desktop.yml', 'utf8')
    for (const d of DOWNLOADS) {
      expect(d.href).toBe(`https://github.com/kairi99/virtual-labs/releases/latest/download/${d.file}`)
      expect(workflow).toContain(d.file)
    }
  })
  it('links each guide from a lab page and from the home section, relatively', () => {
    expect(guideHref('guia-mruv.pdf', '../')).toBe('../guides/guia-mruv.pdf')
    expect(guideHref('guia-mruv.pdf')).toBe('guides/guia-mruv.pdf')
    const groups = guideGroups(labs)
    expect(groups.map((g) => [g.lab.id, g.experiments.length])).toEqual([['mechanics', 6], ['atomic', 4], ['gravitation', 1], ['optics', 3]])
    expect(guideGroups([{ ...labs[2]!, experiments: [{ ...labs[2]!.experiments[0]!, guideFile: undefined }] }])).toEqual([])
  })
  it('parses and strips ?lang= and ?theme= of the hub address', () => {
    expect(parseParams('?lang=es&theme=dark')).toEqual({ lang: 'es', theme: 'dark' })
    expect(parseParams('?lang=fr&theme=pink')).toEqual({ lang: null, theme: null })
    expect(parseParams('?theme=auto').theme).toBe('auto')
    expect(stripParams('?lang=es&theme=dark')).toBe('')
    expect(stripParams('?x=1&lang=es')).toBe('?x=1')
    expect(stripParams('')).toBe('')
  })
})
