// Drives an installed app through its debugging port: node check.mjs <port> <screenshot folder>. Fails if a page does not load or has no WebGL 2, or a printed guide does not open.
import { writeFileSync } from 'node:fs'

const [port, out] = process.argv.slice(2)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
let page
for (let i = 0; i < 60 && !page; i++) {
  page = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json()).then((l) => l.find((t) => t.url.startsWith('app://vlabs/')), () => null)
  if (!page) await sleep(1000)
}
if (!page) throw new Error('the app did not open its window')
const ws = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no })
let id = 0
const send = (method, params = {}) => new Promise((ok) => {
  const n = ++id
  const on = (e) => { const m = JSON.parse(e.data); if (m.id === n) { ws.removeEventListener('message', on); ok(m.result) } }
  ws.addEventListener('message', on)
  ws.send(JSON.stringify({ id: n, method, params }))
})
const evaluate = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true })).result.value

for (const [name, url] of [['home', 'app://vlabs/?lang=es'], ['xrf', 'app://vlabs/atomic/x-ray/?lang=es&exp=xrf'], ['mruv', 'app://vlabs/mechanics/mruv/?lang=es'], ['resonance', 'app://vlabs/mechanics/parametric-resonance/?lang=es']]) {
  await send('Page.navigate', { url })
  await sleep(name === 'home' ? 3000 : 12000)
  const text = await evaluate('document.body.innerText.trim().length')
  const webgl = await evaluate("!!document.createElement('canvas').getContext('webgl2')")
  const canvas = await evaluate('document.querySelectorAll("canvas").length')
  console.log(name, { title: await evaluate('document.title'), text, webgl, canvas })
  writeFileSync(`${out}/${name}.png`, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'))
  if (!(text > 100) || !webgl || (name !== 'home' && !canvas)) throw new Error(`${name} did not load`)
}

// the printed guides: every link serves a PDF, and a click opens the viewer in its own window
await send('Page.navigate', { url: 'app://vlabs/?lang=es' })
await sleep(3000)
const guides = (await send('Runtime.evaluate', { returnByValue: true, awaitPromise: true, expression: `Promise.all([...document.querySelectorAll('#guias a')].map((a) => fetch(a.href).then((r) => r.text()).then((t) => t.startsWith('%PDF'))))` })).result.value
if (!(guides?.length > 0) || guides.includes(false)) throw new Error(`guides: ${JSON.stringify(guides)}`)
await send('Runtime.evaluate', { expression: "document.querySelector('#guias a').click()", userGesture: true })
await sleep(5000)
const opened = (await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json())).find((t) => t.type === 'page' && /^app:.*\.pdf$/.test(t.url))
if (!opened) throw new Error('the guide did not open')
console.log('guides', guides.length, 'opened', opened.url)
ws.close()
