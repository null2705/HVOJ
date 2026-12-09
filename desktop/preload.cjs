const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('hvoj', {
  selectBundle: () => ipcRenderer.invoke('hvoj:select-bundle'),
  dockerCheck: () => ipcRenderer.invoke('hvoj:docker-check'),
  bundlePath: () => ipcRenderer.invoke('hvoj:bundle-path'),
  prepareEnv: () => ipcRenderer.invoke('hvoj:prepare-env'),
  start: () => ipcRenderer.invoke('hvoj:start'),
  stop: () => ipcRenderer.invoke('hvoj:stop'),
  status: () => ipcRenderer.invoke('hvoj:status'),
  openWeb: () => ipcRenderer.invoke('hvoj:open-web'),
  onLog: callback => ipcRenderer.on('hvoj:log', (_event, line) => callback(line))
});
