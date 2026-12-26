const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('login', { send: (value) => ipcRenderer.send('login', value) });
