
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('wum', {
  onModel: cb => ipcRenderer.on('wum:model', (e, m) => cb(m)),
  done: (err, pages) => ipcRenderer.send('wum:done', err, pages)
});
