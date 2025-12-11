const { app, BrowserWindow, ipcMain, dialog, Notification, session, systemPreferences } = require('electron');
const path = require('path');
const { createTray, setTrayStatus } = require('./tray');
const { registerHotkeys, unregisterHotkeys } = require('./hotkeys');
const { setupAutoUpdater } = require('./updater');

// Disable hardware acceleration to prevent renderer crashes
app.disableHardwareAcceleration();

// Chromium flags to fix WebRTC crashes
// CRITICAL: --disable-video-capture prevents Studio Display Camera crash
// This is a known Chromium bug with certain camera drivers on macOS
// Audio/microphone still works - only video capture is disabled
app.commandLine.appendSwitch('disable-video-capture');
app.commandLine.appendSwitch('disable-webrtc-hw-decoding');
app.commandLine.appendSwitch('disable-webrtc-hw-encoding');
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling,MediaSessionService');

// Debug logging (only in development)
if (!app.isPackaged) {
  app.commandLine.appendSwitch('enable-logging');
  app.commandLine.appendSwitch('v', '1');
  app.commandLine.appendSwitch('log-level', '0');
}

// Prevent multiple instances
const gotTheLock = app.requestSingleInstanceLock();
if (!gotTheLock) {
  app.quit();
  process.exit(0);
}

// Keep reference to prevent garbage collection
let mainWindow = null;
let tray = null;
let isCallActive = false;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'IntuiDesk',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,  // Disable sandbox - can cause issues with media device access
    },
  });

  // In development, load from React dev server
  // In production, load from hosted URL (hybrid approach)
  const isDev = !app.isPackaged;

  // Production URL - change this to your hosted React app URL
  const PRODUCTION_URL = 'https://app.intuidesk.com';

  if (isDev) {
    mainWindow.loadURL('http://localhost:3002');
    // Open DevTools in dev mode
    mainWindow.webContents.openDevTools();
  } else {
    // Hybrid approach: load from hosted URL so React updates don't require desktop rebuild
    mainWindow.loadURL(PRODUCTION_URL);
  }

  // Handle target="_blank" links - navigate internally via React Router for internal URLs
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    console.log('[WindowOpen] Intercepted URL:', url);

    try {
      const internalDomains = ['app.intuidesk.com', 'localhost'];
      const urlObj = new URL(url);

      console.log('[WindowOpen] Hostname:', urlObj.hostname);

      if (internalDomains.some(domain => urlObj.hostname.includes(domain))) {
        // Internal URL - send to renderer to navigate via React Router
        const path = urlObj.pathname + urlObj.search + urlObj.hash;
        console.log('[WindowOpen] Internal navigation to:', path);
        mainWindow.webContents.send('navigate', path);
      } else {
        // External URL - open in default browser
        console.log('[WindowOpen] Opening external URL in browser');
        require('electron').shell.openExternal(url);
      }
    } catch (err) {
      console.error('[WindowOpen] Error handling URL:', err);
      // If URL parsing fails, try opening externally
      require('electron').shell.openExternal(url);
    }

    return { action: 'deny' };
  });

  // Handle keyboard shortcuts - soft refresh instead of hard refresh
  mainWindow.webContents.on('before-input-event', (event, input) => {
    // Cmd+R / Ctrl+R - soft refresh (navigate away and back)
    if ((input.meta || input.control) && !input.shift && input.key.toLowerCase() === 'r') {
      event.preventDefault();
      mainWindow.webContents.send('soft-refresh');
    }
    // Block Cmd+N / Ctrl+N (new window)
    if ((input.meta || input.control) && input.key.toLowerCase() === 'n') {
      event.preventDefault();
    }
    // F5 - soft refresh
    if (input.key === 'F5') {
      event.preventDefault();
      mainWindow.webContents.send('soft-refresh');
    }
    // Block Cmd+Shift+R / Ctrl+Shift+R (hard refresh) - just block, no soft refresh
    if ((input.meta || input.control) && input.shift && input.key.toLowerCase() === 'r') {
      event.preventDefault();
    }
  });

  // Prevent close during active call
  mainWindow.on('close', (e) => {
    if (isCallActive) {
      e.preventDefault();
      const choice = dialog.showMessageBoxSync(mainWindow, {
        type: 'warning',
        buttons: ['Stay on Call', 'End Call & Close'],
        defaultId: 0,
        cancelId: 0,
        title: 'Active Call',
        message: 'You have an active call. Are you sure you want to close?',
      });
      if (choice === 1) {
        isCallActive = false;
        mainWindow.destroy();
      }
    }
  });

  // Minimize to tray instead of closing (optional behavior)
  mainWindow.on('minimize', () => {
    // Could hide to tray here if desired
    // mainWindow.hide();
  });

  // Create system tray
  tray = createTray(mainWindow, app);

  // Register global hotkeys
  registerHotkeys(mainWindow);

  // Handle window restore from tray
  mainWindow.on('restore', () => {
    mainWindow.show();
  });
}

// IPC Handlers
ipcMain.on('call-state-changed', (_, active) => {
  isCallActive = active;
  // Update tray status based on call state
  setTrayStatus(active ? 'on-call' : 'available');
});

ipcMain.on('set-tray-status', (_, status) => {
  console.log('[IPC] Received set-tray-status:', status);
  setTrayStatus(status);
});

ipcMain.on('minimize-to-tray', () => {
  if (mainWindow) {
    mainWindow.hide();
  }
});

ipcMain.handle('show-notification', (_, { title, body }) => {
  const notification = new Notification({
    title,
    body,
    urgency: 'critical',
  });

  notification.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  notification.show();
  return true;
});

// App lifecycle
app.whenReady().then(async () => {
  // Set dock icon on macOS (for development mode)
  if (process.platform === 'darwin') {
    const iconPath = path.join(__dirname, '../../resources/icon.png');
    try {
      app.dock.setIcon(iconPath);
      console.log('Dock icon set to:', iconPath);
    } catch (err) {
      console.error('Failed to set dock icon:', err);
    }
  }

  // On macOS, check and request microphone AND camera permissions BEFORE loading the app
  // This prevents crashes from device enumeration without proper permissions
  if (process.platform === 'darwin') {
    console.log('Checking macOS media permissions...');

    const micStatus = systemPreferences.getMediaAccessStatus('microphone');
    console.log('Microphone permission status:', micStatus);

    if (micStatus !== 'granted') {
      console.log('Requesting microphone permission...');
      try {
        const granted = await systemPreferences.askForMediaAccess('microphone');
        console.log('Microphone permission result:', granted);
      } catch (err) {
        console.error('Error requesting microphone permission:', err);
      }
    }

    // Also request camera permission to prevent crash during enumeration
    const camStatus = systemPreferences.getMediaAccessStatus('camera');
    console.log('Camera permission status:', camStatus);

    if (camStatus !== 'granted') {
      console.log('Requesting camera permission...');
      try {
        const granted = await systemPreferences.askForMediaAccess('camera');
        console.log('Camera permission result:', granted);
      } catch (err) {
        console.error('Error requesting camera permission:', err);
      }
    }

    console.log('Permission checks complete, proceeding to create window...');
  }

  // Set up media permission handlers BEFORE creating window
  // Auto-grant microphone access (needed for calls)
  // Prompt for camera access (deferred until explicitly needed)
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    const allowedPermissions = ['media', 'notifications'];

    if (permission === 'media') {
      // Check what type of media is being requested
      const mediaTypes = details.mediaTypes || [];

      // Always allow audio-only requests
      if (mediaTypes.includes('audio') && !mediaTypes.includes('video')) {
        console.log('Auto-granting audio permission');
        return callback(true);
      }

      // For video requests, allow but log it (video is supported but deferred)
      if (mediaTypes.includes('video')) {
        console.log('Granting video permission (user requested)');
        return callback(true);
      }

      // Default: grant media permissions
      return callback(true);
    }

    // Grant other allowed permissions
    if (allowedPermissions.includes(permission)) {
      return callback(true);
    }

    // Deny unknown permissions
    console.log('Denying permission:', permission);
    callback(false);
  });

  // Also handle permission checks (for enumerateDevices)
  // CRITICAL: Block video enumeration to prevent Studio Display Camera crash
  session.defaultSession.setPermissionCheckHandler((webContents, permission, requestingOrigin, details) => {
    const allowedPermissions = ['media', 'notifications'];

    if (permission === 'media') {
      // Check mediaType for enumerate requests
      const mediaType = details.mediaType;

      // Always allow audio enumeration
      if (mediaType === 'audio') {
        return true;
      }

      // BLOCK video enumeration - causes crash with Studio Display Camera
      // Video can be re-enabled later when needed via IPC
      if (mediaType === 'video') {
        console.log('BLOCKING video enumeration to prevent crash');
        return false;
      }

      return true;
    }

    return allowedPermissions.includes(permission);
  });

  createWindow();

  // Setup auto-updater (only in production)
  if (app.isPackaged) {
    setupAutoUpdater();
  }
}).catch(err => {
  console.error('Failed to create window:', err);
});

// Log renderer crashes and recover
app.on('render-process-gone', (event, webContents, details) => {
  console.error('Renderer crashed:', details);
  // Attempt to reload after crash
  if (mainWindow && !mainWindow.isDestroyed()) {
    console.log('Attempting to reload...');
    setTimeout(() => {
      mainWindow.reload();
    }, 1000);
  }
});

// Log unhandled errors
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception:', err);
});

// Handle second instance - focus existing window
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

// macOS: re-create window when dock icon clicked
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  } else if (mainWindow) {
    mainWindow.show();
  }
});

// Clean up on quit
app.on('will-quit', () => {
  unregisterHotkeys();
});

// Keep app running when all windows closed (tray app behavior)
app.on('window-all-closed', () => {
  // On macOS, apps typically stay in dock
  // On Windows/Linux, we keep running in tray
  if (process.platform !== 'darwin') {
    // Don't quit - stay in tray
  }
});
