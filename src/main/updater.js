const { autoUpdater } = require('electron-updater');
const { dialog, BrowserWindow } = require('electron');

// Configure logging
autoUpdater.logger = require('electron').app;
autoUpdater.autoDownload = false; // Don't auto-download, prompt user first

function setupAutoUpdater() {
  // Check for updates on startup (after a short delay to let app load)
  setTimeout(() => {
    console.log('[Updater] Checking for updates...');
    autoUpdater.checkForUpdates().catch(err => {
      console.log('[Updater] Update check failed:', err.message);
    });
  }, 5000);

  // Update available - prompt user
  autoUpdater.on('update-available', (info) => {
    console.log('[Updater] Update available:', info.version);

    const mainWindow = BrowserWindow.getFocusedWindow();
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Available',
      message: `A new version (${info.version}) is available.`,
      detail: 'Would you like to download and install it now?',
      buttons: ['Update Now', 'Later'],
      defaultId: 0,
    }).then(({ response }) => {
      if (response === 0) {
        console.log('[Updater] User chose to update, downloading...');
        autoUpdater.downloadUpdate();
      }
    });
  });

  // No update available
  autoUpdater.on('update-not-available', () => {
    console.log('[Updater] App is up to date');
  });

  // Download progress
  autoUpdater.on('download-progress', (progress) => {
    console.log(`[Updater] Download progress: ${Math.round(progress.percent)}%`);
  });

  // Update downloaded - prompt to restart
  autoUpdater.on('update-downloaded', (info) => {
    console.log('[Updater] Update downloaded:', info.version);

    const mainWindow = BrowserWindow.getFocusedWindow();
    dialog.showMessageBox(mainWindow, {
      type: 'info',
      title: 'Update Ready',
      message: 'Update has been downloaded.',
      detail: 'The app will restart to install the update.',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
    }).then(({ response }) => {
      if (response === 0) {
        console.log('[Updater] Restarting to install update...');
        autoUpdater.quitAndInstall();
      }
    });
  });

  // Error handling
  autoUpdater.on('error', (err) => {
    console.error('[Updater] Error:', err.message);
  });
}

// Manual check (can be triggered from menu or IPC)
function checkForUpdates() {
  autoUpdater.checkForUpdates().catch(err => {
    console.log('[Updater] Manual update check failed:', err.message);
  });
}

module.exports = { setupAutoUpdater, checkForUpdates };
