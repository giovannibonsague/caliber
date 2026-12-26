// A small modal that asks for the username and password a site wants.
const { BrowserWindow, ipcMain } = require('electron');
const path = require('path');

const open = new Map(); // one prompt per server, even if several requests ask

function askLogin(parent, { host, port, realm, isProxy }) {
  const key = `${isProxy}:${host}:${port}:${realm}`;
  if (open.has(key)) return open.get(key);
  const answer = new Promise((resolve) => {
    const box = new BrowserWindow({
      parent, modal: true, width: 380, height: 280, resizable: false, minimizable: false, maximizable: false,
      title: 'Sign in', autoHideMenuBar: true,
      webPreferences: { preload: path.join(__dirname, 'login-preload.js') },
    });
    box.setMenu(null);
    let result = null;
    const done = (e, value) => {
      if (e.sender !== box.webContents) return;
      result = value && { user: String(value.user), password: String(value.password) };
      box.close();
    };
    ipcMain.on('login', done);
    box.on('closed', () => {
      ipcMain.removeListener('login', done);
      open.delete(key);
      resolve(result);
    });
    box.loadFile(path.join(__dirname, 'ui', 'login.html'), { query: { server: `${isProxy ? 'Proxy ' : ''}${host}:${port}` } });
  });
  open.set(key, answer);
  return answer;
}

module.exports = { askLogin };
