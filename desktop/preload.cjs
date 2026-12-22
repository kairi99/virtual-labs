// Tells the main process the page's language, so the menu follows the site's ES/EN switch. Exposes nothing to the page.
const { ipcRenderer } = require('electron')

addEventListener('DOMContentLoaded', () => {
  const send = () => ipcRenderer.send('lang', document.documentElement.lang)
  new MutationObserver(send).observe(document.documentElement, { attributeFilter: ['lang'] })
  send()
})
