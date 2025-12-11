const { Tray, Menu, nativeImage } = require('electron');
const path = require('path');

let tray = null;
let mainWindowRef = null;
let appRef = null;

const TRAY_ICONS = {
  available: 'available.png',
  'on-call': 'on-call.png',
  ringing: 'ringing.png',
  offline: 'offline.png',
};

const STATUS_TEXT = {
  available: 'Available',
  'on-call': 'On Call',
  ringing: 'Incoming Call',
  offline: 'Offline',
};

function createTray(mainWindow, app) {
  mainWindowRef = mainWindow;
  appRef = app;

  const iconPath = path.join(__dirname, '../../resources/tray/available.png');

  // Create a simple icon if file doesn't exist
  let icon;
  try {
    icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
      // Create a simple colored icon as fallback
      icon = createFallbackIcon('available');
    }
  } catch (e) {
    icon = createFallbackIcon('available');
  }

  tray = new Tray(icon);
  tray.setToolTip('Call Center - Available');

  updateContextMenu('available');

  // Click to toggle window visibility
  tray.on('click', () => {
    if (mainWindowRef) {
      if (mainWindowRef.isVisible()) {
        mainWindowRef.hide();
      } else {
        mainWindowRef.show();
        mainWindowRef.focus();
      }
    }
  });

  return tray;
}

function createFallbackIcon(status) {
  // Create a simple 16x16 colored icon
  const colors = {
    available: '#22c55e',   // green
    'on-call': '#f97316',   // orange
    ringing: '#eab308',     // yellow
    offline: '#6b7280',     // gray
  };

  const color = colors[status] || colors.available;

  // Create a data URL for a simple colored circle
  const size = 16;
  const canvas = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <circle cx="${size/2}" cy="${size/2}" r="${size/2 - 1}" fill="${color}"/>
  </svg>`;

  return nativeImage.createFromDataURL(
    `data:image/svg+xml;base64,${Buffer.from(canvas).toString('base64')}`
  );
}

function updateContextMenu(status) {
  if (!tray) return;

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Open Call Center',
      click: () => {
        if (mainWindowRef) {
          mainWindowRef.show();
          mainWindowRef.focus();
        }
      }
    },
    { type: 'separator' },
    {
      label: `Status: ${STATUS_TEXT[status] || 'Unknown'}`,
      enabled: false
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        if (appRef) {
          appRef.quit();
        }
      }
    },
  ]);

  tray.setContextMenu(contextMenu);
}

function setTrayStatus(status) {
  console.log('[Tray] setTrayStatus called with:', status);

  if (!tray) {
    console.log('[Tray] No tray instance, ignoring status change');
    return;
  }

  if (!TRAY_ICONS[status]) {
    console.log('[Tray] Unknown status:', status, '- valid options:', Object.keys(TRAY_ICONS));
    return;
  }

  const iconPath = path.join(__dirname, `../../resources/tray/${TRAY_ICONS[status]}`);
  console.log('[Tray] Loading icon from:', iconPath);

  let icon;
  try {
    icon = nativeImage.createFromPath(iconPath);
    if (icon.isEmpty()) {
      icon = createFallbackIcon(status);
    }
  } catch (e) {
    icon = createFallbackIcon(status);
  }

  tray.setImage(icon);
  tray.setToolTip(`Call Center - ${STATUS_TEXT[status] || 'Unknown'}`);
  updateContextMenu(status);
  console.log('[Tray] Status updated to:', status);
}

module.exports = { createTray, setTrayStatus };
