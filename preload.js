const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('chiNative', {
  getPathForFile: (file) => {
    try {
      return webUtils && typeof webUtils.getPathForFile === 'function' ? webUtils.getPathForFile(file) : (file?.path || null);
    } catch {
      return file?.path || null;
    }
  },
  // Frameless window drag & state IPC (works at any window size and any CSS zoom scale)
  startWindowDrag: () => ipcRenderer.invoke('chi-win-drag-start'),
  moveWindowDrag: () => ipcRenderer.send('chi-win-drag-move'),
  endWindowDrag: () => ipcRenderer.send('chi-win-drag-end'),
  toggleMaximize: () => ipcRenderer.invoke('chi-win-toggle-maximize'),
  getWindowState: () => ipcRenderer.invoke('chi-win-get-state'),
  onWindowStateChange: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const handler = (_ev, state) => { try { cb(state); } catch {} };
    ipcRenderer.on('chi-win-state', handler);
    return () => ipcRenderer.removeListener('chi-win-state', handler);
  },
  // Save/Discard prompt on window close
  onCloseRequest: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const handler = () => { try { cb(); } catch {} };
    ipcRenderer.on('chi-close-requested', handler);
    return () => ipcRenderer.removeListener('chi-close-requested', handler);
  },
  ackCloseRequest: () => ipcRenderer.send('chi-close-ack'),
  confirmClose: (allow) => ipcRenderer.send('chi-close-response', !!allow),
  requestClose: () => ipcRenderer.send('chi-window-close'),
  // Background-load splash handshake (eliminates white flash before launch animation)
  signalAppReadyForSplash: (opts) => ipcRenderer.send('chi-app-ready-for-splash', opts || {}),
  onSplashBegin: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const handler = () => { try { cb(); } catch {} };
    ipcRenderer.on('chi-splash-begin', handler);
    return () => ipcRenderer.removeListener('chi-splash-begin', handler);
  },
  signalSplashDone: () => ipcRenderer.send('chi-splash-done'),
  setSplashEnabled: (enabled) => ipcRenderer.send('chi-set-splash-enabled', !!enabled),
  getSettingsSync: () => {
    try { return ipcRenderer.sendSync('chi-get-settings-sync'); } catch { return null; }
  },
  saveSettings: (cfg) => ipcRenderer.send('chi-save-settings', cfg || {}),
  getSplashUi: () => ipcRenderer.invoke('chi-get-splash-ui'),
  saveSplashUi: (meta) => ipcRenderer.invoke('chi-save-splash-ui', meta),
  onGpuCrashed: (cb) => {
    if (typeof cb !== 'function') return () => {};
    const handler = (_ev, info) => { try { cb(info); } catch {} };
    ipcRenderer.on('chi:gpu-crashed', handler);
    return () => ipcRenderer.removeListener('chi:gpu-crashed', handler);
  },
});
