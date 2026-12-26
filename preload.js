const { contextBridge, ipcRenderer } = require('electron');

const on = (channel) => (fn) => ipcRenderer.on(channel, (_e, value) => fn(value));

contextBridge.exposeInMainWorld('caliber', {
  do: (name, arg) => ipcRenderer.invoke('action', name, arg),
  ask: (payload) => ipcRenderer.invoke('ask', payload),
  updateModels: () => ipcRenderer.invoke('update-models'),
  onState: on('state'),
  onFocusAddress: on('focus-address'),
  onFocusSearch: on('focus-search'),
  onPinned: on('pinned'),
  onFocusFind: on('focus-find'),
  onFound: on('found'),
});
