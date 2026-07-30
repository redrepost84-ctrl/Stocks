const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    downloadUpdate: (url) => ipcRenderer.send('download-update', url),
    installUpdate: () => ipcRenderer.send('install-update'),
    onDownloadProgress: (callback) => ipcRenderer.on('download-progress', callback)
});
