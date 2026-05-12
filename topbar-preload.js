const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('topBarApi', {
  openControls: () => ipcRenderer.send('widget:show-controls'),
  toggleSettings: () => ipcRenderer.send('widget:toggle-controls')
});
