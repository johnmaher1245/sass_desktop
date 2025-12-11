const { contextBridge, ipcRenderer } = require('electron');

// Global error handler to prevent crashes from undefined variables
window.addEventListener('error', (event) => {
  console.error('Caught error:', event.error);
  // Prevent the error from crashing the renderer
  event.preventDefault();
});

window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
  event.preventDefault();
});

// Expose safe APIs to renderer (React app)
contextBridge.exposeInMainWorld('electronAPI', {
  // Platform detection
  isElectron: true,
  platform: process.platform,

  // Call state management (for close protection)
  setCallActive: (isActive) => ipcRenderer.send('call-state-changed', isActive),

  // Native notifications
  showNotification: (title, body) =>
    ipcRenderer.invoke('show-notification', { title, body }),

  // Tray status updates
  // status: 'available' | 'on-call' | 'ringing' | 'offline'
  setTrayStatus: (status) => ipcRenderer.send('set-tray-status', status),

  // Window controls
  minimizeToTray: () => ipcRenderer.send('minimize-to-tray'),

  // Hotkey events (main process -> renderer)
  onHotkeyPressed: (callback) => {
    ipcRenderer.on('hotkey-pressed', (_, action) => callback(action));
  },

  // Remove hotkey listener
  removeHotkeyListener: () => {
    ipcRenderer.removeAllListeners('hotkey-pressed');
  },

  // Navigation events (for target="_blank" internal links)
  onNavigate: (callback) => {
    ipcRenderer.on('navigate', (_, path) => callback(path));
  },

  // Remove navigate listener
  removeNavigateListener: () => {
    ipcRenderer.removeAllListeners('navigate');
  },

  // Soft refresh (navigate away and back without killing WebRTC)
  onSoftRefresh: (callback) => {
    ipcRenderer.on('soft-refresh', () => callback());
  },

  // Remove soft refresh listener
  removeSoftRefreshListener: () => {
    ipcRenderer.removeAllListeners('soft-refresh');
  },
});
