const { globalShortcut } = require('electron');

let mainWindowRef = null;

const DEFAULT_HOTKEYS = {
  answerCall: 'CommandOrControl+Shift+A',
  hangup: 'CommandOrControl+Shift+H',
  toggleMute: 'CommandOrControl+Shift+M',
};

function registerHotkeys(mainWindow) {
  mainWindowRef = mainWindow;

  // Answer incoming call
  const answerRegistered = globalShortcut.register(DEFAULT_HOTKEYS.answerCall, () => {
    if (mainWindowRef && !mainWindowRef.isDestroyed()) {
      mainWindowRef.webContents.send('hotkey-pressed', 'answer');
      // Also bring window to front
      mainWindowRef.show();
      mainWindowRef.focus();
    }
  });

  if (!answerRegistered) {
    console.warn('Failed to register answer hotkey:', DEFAULT_HOTKEYS.answerCall);
  }

  // Hangup call
  const hangupRegistered = globalShortcut.register(DEFAULT_HOTKEYS.hangup, () => {
    if (mainWindowRef && !mainWindowRef.isDestroyed()) {
      mainWindowRef.webContents.send('hotkey-pressed', 'hangup');
    }
  });

  if (!hangupRegistered) {
    console.warn('Failed to register hangup hotkey:', DEFAULT_HOTKEYS.hangup);
  }

  // Toggle mute
  const muteRegistered = globalShortcut.register(DEFAULT_HOTKEYS.toggleMute, () => {
    if (mainWindowRef && !mainWindowRef.isDestroyed()) {
      mainWindowRef.webContents.send('hotkey-pressed', 'mute');
    }
  });

  if (!muteRegistered) {
    console.warn('Failed to register mute hotkey:', DEFAULT_HOTKEYS.toggleMute);
  }

  console.log('Global hotkeys registered:');
  console.log('  Answer call:', DEFAULT_HOTKEYS.answerCall);
  console.log('  Hangup:', DEFAULT_HOTKEYS.hangup);
  console.log('  Toggle mute:', DEFAULT_HOTKEYS.toggleMute);
}

function unregisterHotkeys() {
  globalShortcut.unregisterAll();
  console.log('Global hotkeys unregistered');
}

module.exports = { registerHotkeys, unregisterHotkeys, DEFAULT_HOTKEYS };
