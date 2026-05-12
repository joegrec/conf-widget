const { app, BrowserWindow, BrowserView, ipcMain } = require('electron');
const path = require('path');

const DEFAULT_CONFIG = {
  url: '',
  margins: { top: 64, right: 16, bottom: 64, left: 16 },
  zoom: 1
};

let widgetWindow;
let controlsWindow;
let contentView;
let topBarView;
let currentConfig = { ...DEFAULT_CONFIG };

const TOP_BAR_HEIGHT = 44;

function applyViewBounds() {
  if (!widgetWindow || widgetWindow.isDestroyed() || !contentView) return;

  const [winWidth, winHeight] = widgetWindow.getContentSize();
  const { top, right, bottom, left } = currentConfig.margins;

  if (topBarView) {
    topBarView.setBounds({ x: 0, y: 0, width: winWidth, height: TOP_BAR_HEIGHT });
    topBarView.setAutoResize({ width: true });
  }

  contentView.setBounds({
    x: -left,
    y: -top,
    width: winWidth + left + right,
    height: Math.max(100, winHeight + top + bottom)
  });

  contentView.setAutoResize({ width: true, height: true });
}

async function applyConfig(config) {
  currentConfig = config;
  if (!contentView) return;

  contentView.webContents.setZoomFactor(config.zoom);
  applyViewBounds();

  const targetUrl = config.url?.trim();
  if (!targetUrl) return;

  const currentUrl = contentView.webContents.getURL();
  if (currentUrl !== targetUrl) {
    try {
      await contentView.webContents.loadURL(targetUrl);
    } catch (error) {
      if (!String(error?.message || '').includes('ERR_ABORTED')) {
        console.error('Failed to load URL:', error);
      }
    }
  }
}

function createWidgetWindow() {
  widgetWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    title: 'Confluence Widget',
    backgroundColor: '#111827',
    autoHideMenuBar: true,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0b1220',
      symbolColor: '#e2e8f0',
      height: TOP_BAR_HEIGHT
    },
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  topBarView = new BrowserView({
    webPreferences: {
      preload: path.join(__dirname, 'topbar-preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  contentView = new BrowserView({
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  widgetWindow.addBrowserView(contentView);
  widgetWindow.addBrowserView(topBarView);
  widgetWindow.setTopBrowserView(topBarView);

  topBarView.webContents.loadFile(path.join(__dirname, 'topbar.html'));

  applyViewBounds();
  widgetWindow.on('resize', applyViewBounds);
  widgetWindow.on('closed', () => { contentView = null; topBarView = null; });

  applyConfig(currentConfig);
}

function toggleControlsWindow() {
  if (!controlsWindow || controlsWindow.isDestroyed()) {
    createControlsWindow();
    return;
  }
  if (controlsWindow.isVisible()) controlsWindow.hide();
  else { controlsWindow.show(); controlsWindow.focus(); }
}

function showControlsWindow() {
  if (!controlsWindow || controlsWindow.isDestroyed()) {
    createControlsWindow();
    return;
  }
  controlsWindow.show();
  controlsWindow.focus();
}

function createControlsWindow() {
  controlsWindow = new BrowserWindow({
    width: 420,
    height: 620,
    title: 'Confluence Widget Controls',
    autoHideMenuBar: true,
    resizable: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });
  controlsWindow.loadFile(path.join(__dirname, 'controls.html'));
}

app.whenReady().then(() => {
  createWidgetWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWidgetWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-default-config', async () => currentConfig);
ipcMain.on('widget:update-config', (_event, config) => { applyConfig(config); });
ipcMain.on('widget:reload', () => {
  if (contentView && !contentView.webContents.isDestroyed()) contentView.webContents.reload();
});
ipcMain.on('widget:toggle-controls', () => { toggleControlsWindow(); });
ipcMain.on('widget:show-controls', () => { showControlsWindow(); });
