const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('widgetApi', {
  getDefaultConfig: () => ipcRenderer.invoke('get-default-config'),
  updateConfig: (config) => ipcRenderer.send('widget:update-config', config),
  reloadWidget: () => ipcRenderer.send('widget:reload'),
  onApplyConfig: (listener) => ipcRenderer.on('widget:apply-config', (_event, config) => listener(config)),
  onReload: (listener) => ipcRenderer.on('widget:reload', () => listener())
});
