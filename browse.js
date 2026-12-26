// Everyday browser behaviour that Electron doesn't provide on its own.
const { Menu, clipboard, shell } = require('electron');

function contextMenu(wc, params, { openTab }) {
  const items = [];
  const add = (...more) => items.push(...(items.length ? [{ type: 'separator' }] : []), ...more);
  const web = (url) => /^https?:/.test(url);
  if (web(params.linkURL)) add(
    { label: 'Open link in new tab', click: () => openTab(params.linkURL) },
    { label: 'Copy link address', click: () => clipboard.writeText(params.linkURL) },
  );
  if (params.mediaType === 'image') add(
    { label: 'Save image', click: () => wc.downloadURL(params.srcURL) },
    { label: 'Copy image', click: () => wc.copyImageAt(params.x, params.y) },
  );
  if (params.isEditable) add({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' });
  else if (params.selectionText.trim()) add(
    { role: 'copy' },
    { label: 'Search the web for selection', click: () => openTab(`https://duckduckgo.com/?q=${encodeURIComponent(params.selectionText.trim().slice(0, 300))}`) },
  );
  add(
    { label: 'Back', enabled: wc.navigationHistory.canGoBack(), click: () => wc.navigationHistory.goBack() },
    { label: 'Forward', enabled: wc.navigationHistory.canGoForward(), click: () => wc.navigationHistory.goForward() },
    { label: 'Reload', click: () => wc.reload() },
    { label: 'Inspect', click: () => wc.inspectElement(params.x, params.y) },
  );
  return Menu.buildFromTemplate(items);
}

// Electron asks where to save; this reports progress and remembers the last file.
function watchDownloads(session, report) {
  let last = '';
  session.on('will-download', (_e, item) => {
    const name = item.getFilename();
    const percent = () => (item.getTotalBytes() ? ` ${Math.floor((item.getReceivedBytes() / item.getTotalBytes()) * 100)}%` : '');
    item.on('updated', () => report(`${name}${percent()}`));
    item.once('done', (_ev, result) => {
      if (result === 'completed') last = item.getSavePath();
      report(result === 'completed' ? `${name} saved` : result === 'cancelled' ? '' : `${name} failed`);
    });
  });
  return () => last && shell.showItemInFolder(last);
}

module.exports = { contextMenu, watchDownloads };
