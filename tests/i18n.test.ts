import { afterEach, describe, expect, it, vi } from 'vitest'
import { consumeParams, loadLang } from '../src/persist.ts'
import { fmt, resolveLang, t } from '../src/i18n.ts'

describe('resolveLang', () => {
  it('prefers ?lang=, then the stored choice, then Spanish', () => {
    expect(resolveLang('es', 'en')).toBe('es')
    expect(resolveLang('en', 'es')).toBe('en')
    expect(resolveLang(null, 'es')).toBe('es')
    expect(resolveLang(null, null)).toBe('es')
  })
  it('ignores invalid values', () => {
    expect(resolveLang('fr', 'es')).toBe('es')
    expect(resolveLang('fr', 'de')).toBe('es')
    expect(resolveLang('', '')).toBe('es')
  })
})
describe('text helpers', () => {
  it('picks a language and fills placeholders', () => {
    expect(t({ en: 'a', es: 'b' }, 'es')).toBe('b')
    expect(fmt('Open: {title} {n}', { title: 'X', n: 2 })).toBe('Open: X 2')
  })
})

describe('default language rule (persist)', () => {
  const setup = (search: string, stored: string | null) => {
    const store = new Map<string, string>(stored ? [['vlabs:lang', stored]] : [])
    vi.stubGlobal('navigator', { language: 'en-US', languages: ['en-US'] })
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) })
    vi.stubGlobal('location', { search, pathname: '/', hash: '' })
    vi.stubGlobal('history', { state: null, replaceState: () => {} })
    return store
  }
  afterEach(() => vi.unstubAllGlobals())
  it('nothing stored gives Spanish even with an English browser, and stores nothing', () => {
    const store = setup('', null)
    consumeParams()
    expect(loadLang()).toBe('es')
    expect(store.size).toBe(0)
  })
  it('stored English gives English', () => { setup('', 'en'); consumeParams(); expect(loadLang()).toBe('en') })
  it('?lang=en gives English and is saved', () => {
    const store = setup('?lang=en', null)
    consumeParams()
    expect(loadLang()).toBe('en')
    expect(store.get('vlabs:lang')).toBe('en')
  })
})
