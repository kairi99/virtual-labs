// Link building. Every link is relative, ends with a slash and carries the language. Pages are real static pages:
// the chooser is /index.html, a lab is /<lab>/index.html, an experiment is /<lab>/<experiment>/.
import type { Experiment, Lab, Lang } from './labs.ts'
import { isLang } from './i18n.ts'

export type Theme = 'auto' | 'light' | 'dark'

const q = (lang: Lang): string => `?lang=${lang}`

/** From the chooser (/) to a lab page. */
export const labHref = (lab: Pick<Lab, 'slug'>, lang: Lang): string => `${lab.slug}/${q(lang)}`
/** From a lab page (/<lab>/) to an experiment. */
export const experimentHref = (x: Pick<Experiment, 'slug' | 'query'>, lang: Lang, theme: Theme = 'auto'): string =>
  `${x.slug}/?${x.query ? `${x.query}&` : ''}lang=${lang}${theme === 'auto' ? '' : `&theme=${theme}`}`
/** Links inside a chooser card, in focus order: the title, one per open experiment, the "Enter laboratory" action. */
export function labCardLinks(lab: Pick<Lab, 'slug' | 'experiments'>, lang: Lang, theme: Theme = 'auto'): { title: string; experiments: { id: string; href: string }[]; action: string } {
  const href = `${lab.slug}/${q(lang)}`
  return {
    title: href,
    // From the chooser an experiment is two levels down.
    experiments: lab.experiments.filter((x) => x.status === 'ready').map((x) => ({ id: x.id, href: `${lab.slug}/${experimentHref(x, lang, theme)}` })),
    action: href,
  }
}
/** The printed guide of an experiment, from the chooser (`base` '') or from a lab page (`base` '../'). */
export const guideHref = (file: string, base: '' | '../' = ''): string => `${base}guides/${file}`
/** The home page's guide list: the laboratories that have guides, each with its experiments that do. */
export const guideGroups = (all: readonly Lab[]): { lab: Lab; experiments: (Experiment & { guideFile: string })[] }[] =>
  all.map((lab) => ({ lab, experiments: lab.experiments.filter((x): x is Experiment & { guideFile: string } => !!x.guideFile) }))
    .filter((g) => g.experiments.length > 0)

const LATEST = 'https://github.com/kairi99/virtual-labs/releases/latest/download/'
/** The desktop installers. The release also has them with the version in the name; these names never change. */
export const DOWNLOADS = [
  { os: 'windows', label: 'Windows (.exe)', file: 'VirtualPhysicsLab-windows-x64-setup.exe' },
  { os: 'deb', label: 'Linux (.deb)', file: 'VirtualPhysicsLab-linux-amd64.deb' },
  { os: 'appimage', label: 'Linux (AppImage)', file: 'VirtualPhysicsLab-linux-x86_64.AppImage' },
].map((d) => ({ ...d, href: LATEST + d.file }))

/** From a lab page back to the chooser. */
export const chooserHref = (lang: Lang): string => `../${q(lang)}`

/** `?lang=` and `?theme=` of an incoming address (null when absent or invalid). `theme=auto` is a valid explicit choice. */
export function parseParams(search: string): { lang: Lang | null; theme: Theme | null } {
  const p = new URLSearchParams(search)
  const lang = p.get('lang'), theme = p.get('theme')
  return { lang: isLang(lang) ? lang : null, theme: theme === 'light' || theme === 'dark' || theme === 'auto' ? theme : null }
}
/** The same query without `lang` and `theme` (other parameters stay). Empty string, or starts with `?`. */
export function stripParams(search: string): string {
  const p = new URLSearchParams(search)
  p.delete('lang'); p.delete('theme')
  const r = p.toString()
  return r ? `?${r}` : ''
}
