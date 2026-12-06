const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('orLaDaatDesktop', {
  platform: process.platform,
  isElectron: true,
  recognizeWav: (payload) => ipcRenderer.invoke('orladaat:recognize-wav', payload),
  fetchModelCached: (url) => ipcRenderer.invoke('orladaat:fetch-model-cached', url),
  downloadAndRunUpdate: (payload) => ipcRenderer.invoke('orladaat:download-update', payload),
  openExternalUrl: (url) => ipcRenderer.invoke('orladaat:open-external-url', url),
  onUpdateProgress: (cb) => {
    const listener = (_ev, data) => cb(data);
    ipcRenderer.on('orladaat:update-progress', listener);
    return () => ipcRenderer.removeListener('orladaat:update-progress', listener);
  },
  exitApp: () => ipcRenderer.invoke('orladaat:exit-app'),
});
