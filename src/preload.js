const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('desktop', {
  onSettings: (f) => ipcRenderer.on('settings', (_e, s) => f(s)),
  onMedia: (f) => ipcRenderer.on('media', (_e, m) => f(m)),
  menu: () => ipcRenderer.send('menu'),
  clickThrough: (on) => ipcRenderer.send('click-through', on),
  dragStart: () => ipcRenderer.send('drag-start'),
  dragEnd: () => ipcRenderer.send('drag-end'),
});
