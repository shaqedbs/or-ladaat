const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('orLaDaatDesktop', {
  platform: process.platform,
});
