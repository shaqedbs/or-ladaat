const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('orLaDaatDesktop', {
  platform: process.platform,
  isElectron: true,
  recognizeWav: (payload) => ipcRenderer.invoke('orladaat:recognize-wav', payload),
  fetchModelCached: (url) => ipcRenderer.invoke('orladaat:fetch-model-cached', url),
  exitApp: () => ipcRenderer.invoke('orladaat:exit-app'),
});
