// Desktop shell: serves the assembled site from app://vlabs/ with no network port and no internet access.
const { app, BrowserWindow, ipcMain, Menu, protocol, screen, session, shell } = require('electron')
const { readFile, stat } = require('node:fs/promises')
const path = require('node:path')
const { isAppUrl, isExternalUrl, isGuideUrl, mimeType, resolveSitePath, resolveVendorPath } = require('./rules.cjs')

const HOME = 'app://vlabs/'
const resources = app.isPackaged ? process.resourcesPath : __dirname
const site = app.isPackaged ? path.join(resources, 'site') : path.join(__dirname, '..', 'dist')
const vendor = path.join(resources, 'vendor')
const icon = app.isPackaged ? path.join(resources, 'icon.png') : path.join(__dirname, 'build', 'icon.png')
const ALLOWED_PERMISSIONS = ['clipboard-sanitized-write', 'fullscreen', 'screen-wake-lock']

// WebGL without a usable GPU: Chromium only falls back to software rendering (SwiftShader) with this switch.
// Its "unsafe" concerns untrusted web content; this app only ever loads its own files.
app.commandLine.appendSwitch('enable-unsafe-swiftshader')
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, codeCache: true } }])

async function sendFile(file, headers) {
  try { return new Response(await readFile(file), { headers: { 'content-type': mimeType(file), ...headers } }) } catch { return new Response(null, { status: 404 }) }
}

async function serveSite(request) {
  const found = resolveSitePath(site, request.url)
  if (!found) return new Response(null, { status: 403 })
  // a folder without its slash would break the page's relative links
  if ((await stat(found.file).catch(() => null))?.isDirectory()) {
    const u = new URL(request.url)
    return Response.redirect(`app://vlabs${u.pathname}/${u.search}`, 301)
  }
  return sendFile(found.file)
}

// Nothing is fetched from the internet: pinned CDN packages come from the bundled copies, the rest is refused.
function serveRemote(request) {
  const file = resolveVendorPath(vendor, request.url)
  if (file) return sendFile(file, { 'access-control-allow-origin': '*' })
  console.warn(`blocked: ${request.url}`)
  return new Response(null, { status: 403 })
}

const MENU = {
  es: { go: 'Ir', back: 'Atrás', home: 'Inicio', reload: 'Recargar', quit: 'Salir', view: 'Ver', zoomIn: 'Acercar', zoomOut: 'Alejar', zoomReset: 'Tamaño normal', full: 'Pantalla completa' },
  en: { go: 'Go', back: 'Back', home: 'Home', reload: 'Reload', quit: 'Quit', view: 'View', zoomIn: 'Zoom in', zoomOut: 'Zoom out', zoomReset: 'Actual size', full: 'Full screen' },
}
let menuLang
function setMenu(lang) {
  if (lang === menuLang || !Object.hasOwn(MENU, lang)) return
  menuLang = lang
  const t = MENU[lang]
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: t.go, submenu: [
      { label: t.back, accelerator: 'Alt+Left', click: (_i, w) => w?.webContents.navigationHistory.goBack() },
      { label: t.home, accelerator: 'Alt+Home', click: (_i, w) => w?.loadURL(HOME) },
      { label: t.reload, role: 'reload' },
      { type: 'separator' },
      { label: t.quit, role: 'quit', accelerator: 'CmdOrCtrl+Q' },
    ] },
    { label: t.view, submenu: [
      { label: t.zoomIn, role: 'zoomIn' },
      { label: t.zoomOut, role: 'zoomOut' },
      { label: t.zoomReset, role: 'resetZoom' },
      { type: 'separator' },
      { label: t.full, role: 'togglefullscreen' },
    ] },
  ]))
}

const webPreferences = { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false }

function createWindow() {
  const area = screen.getPrimaryDisplay().workAreaSize
  const win = new BrowserWindow({ width: Math.min(1280, area.width), height: Math.min(860, area.height), minWidth: 360, minHeight: 480, title: 'Virtual Physics Lab', icon, webPreferences })
  win.loadURL(HOME)
}

// Every window, including the ones the pages open: own pages only; https links go to the system browser.
app.on('web-contents-created', (_e, contents) => {
  const openOutside = (url) => { if (isExternalUrl(url)) shell.openExternal(url) }
  contents.on('will-navigate', (event, url) => { if (!isAppUrl(url)) { event.preventDefault(); openOutside(url) } })
  contents.on('will-attach-webview', (event) => event.preventDefault())
  // the simulations open their help pages in a new window, which keeps the running experiment as it is
  contents.setWindowOpenHandler(({ url }) => {
    // a printed guide is shown by the built-in PDF viewer (with print and save), which needs `plugins`
    if (isAppUrl(url)) return { action: 'allow', overrideBrowserWindowOptions: { icon, webPreferences: { ...webPreferences, plugins: isGuideUrl(url) } } }
    openOutside(url)
    return { action: 'deny' }
  })
})

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => { const [w] = BrowserWindow.getAllWindows(); if (w) { if (w.isMinimized()) w.restore(); w.focus() } })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(() => {
    protocol.handle('app', serveSite)
    protocol.handle('https', serveRemote)
    protocol.handle('http', serveRemote)
    session.defaultSession.webRequest.onBeforeRequest({ urls: ['ws://*/*', 'wss://*/*'] }, (_d, done) => done({ cancel: true }))
    // downloads keep Electron's "save as" dialog, which would otherwise be titled with the blob: address
    session.defaultSession.on('will-download', (_e, item) => item.setSaveDialogOptions({ title: item.getFilename(), defaultPath: path.join(app.getPath('downloads'), item.getFilename()) }))
    session.defaultSession.setPermissionRequestHandler((_c, permission, done) => done(ALLOWED_PERMISSIONS.includes(permission)))
    session.defaultSession.setPermissionCheckHandler((_c, permission) => ALLOWED_PERMISSIONS.includes(permission))
    ipcMain.on('lang', (_e, lang) => setMenu(lang))
    setMenu(app.getLocale().startsWith('es') ? 'es' : 'en')
    createWindow()
  })
}
