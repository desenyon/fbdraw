// fbdraw - Electron Preload Script
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('fbdrawAPI', {
    saveFile: (content) => ipcRenderer.invoke('save-file', content),
    exportFile: (data, ext) => ipcRenderer.invoke('export-file', data, ext),

    onFileOpened: (callback) => {
        ipcRenderer.on('file-opened', (event, content, filepath) => callback(content, filepath));
    },
    onRequestSave: (callback) => {
        ipcRenderer.on('request-save', () => callback());
    },
    onRequestExport: (callback) => {
        ipcRenderer.on('request-export', (event, format) => callback(format));
    }
});
