// The app is offline: copies into vendor/ every package that the assembled site (../dist) loads from a CDN, taken from
// node_modules at exactly the version the site asks for. Fails on any other CDN reference, so none ships unnoticed.
const fs = require('node:fs')
const path = require('node:path')

const site = path.join(__dirname, '..', 'dist')
const out = path.join(__dirname, 'vendor')
const fail = (msg) => { console.error(`vendor: ${msg}`); process.exit(1) }

// a plain hub build (`npm run build`) has no simulations: never package that
const { labs } = require('../src/labs.ts')
for (const lab of labs) {
  for (const x of lab.experiments.filter((x) => x.status === 'ready')) {
    if (!fs.existsSync(path.join(site, lab.slug, x.slug, 'index.html'))) fail(`${lab.slug}/${x.slug} is missing from ../dist: run \`npm run assemble\` in the parent folder first`)
  }
}

const wanted = new Set()
for (const name of fs.readdirSync(site, { recursive: true })) {
  if (!/\.(html|js|css)$/.test(name)) continue
  const text = fs.readFileSync(path.join(site, name), 'utf8')
  for (const m of text.matchAll(/https?:\/\/(cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com|esm\.sh|fonts\.googleapis\.com|fonts\.gstatic\.com)\/[^\s'"`)]*/g)) {
    const pkg = /^https:\/\/cdn\.jsdelivr\.net\/npm\/([a-z0-9][\w.-]*)@(\d+\.\d+\.\d+)\//.exec(m[0])
    if (!pkg) fail(`${name} loads ${m[0]}, which the desktop app cannot serve offline`)
    wanted.add(`${pkg[1]}@${pkg[2]}`)
  }
}

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(out)
for (const spec of wanted) {
  const [name, version] = spec.split('@')
  const from = path.join(__dirname, 'node_modules', name)
  const have = fs.existsSync(from) ? JSON.parse(fs.readFileSync(path.join(from, 'package.json'), 'utf8')).version : 'none'
  if (have !== version) fail(`the site needs ${spec} but desktop/node_modules has ${have}: pin that version in desktop/package.json`)
  for (const part of ['package.json', 'LICENSE', 'build', 'dist', 'examples/jsm']) {
    if (fs.existsSync(path.join(from, part))) fs.cpSync(path.join(from, part), path.join(out, spec, part), { recursive: true })
  }
  console.log(`vendor: ${spec}`)
}
