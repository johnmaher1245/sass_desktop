const { dialog, BrowserWindow, shell, app } = require('electron');
const https = require('https');

// Update check URL - points to latest-mac.yml on S3
const UPDATE_URL = 'https://intuidesk-downloads.s3.us-east-2.amazonaws.com/updates/latest-mac.yml';
const UPDATES_BASE = 'https://intuidesk-downloads.s3.us-east-2.amazonaws.com/updates/';

// Construct ZIP download URL for a specific version (from updates folder)
function getDownloadUrl(version) {
  return `${UPDATES_BASE}IntuiDesk-${version}-arm64-mac.zip`;
}

function setupAutoUpdater() {
  // Check for updates on startup (after a short delay to let app load)
  setTimeout(() => {
    console.log('[Updater] Checking for updates...');
    checkForUpdates();
  }, 5000);
}

function checkForUpdates(silent = true) {
  const currentVersion = app.getVersion();
  console.log('[Updater] Current version:', currentVersion);

  https.get(UPDATE_URL, (res) => {
    let data = '';
    res.on('data', chunk => data += chunk);
    res.on('end', () => {
      try {
        // Parse YAML manually (simple format)
        const versionMatch = data.match(/^version:\s*(.+)$/m);
        if (!versionMatch) {
          console.log('[Updater] Could not parse version from yml');
          return;
        }

        const latestVersion = versionMatch[1].trim();
        console.log('[Updater] Latest version:', latestVersion);

        if (isNewerVersion(latestVersion, currentVersion)) {
          console.log('[Updater] Update available!');
          showUpdateDialog(latestVersion);
        } else {
          console.log('[Updater] App is up to date');
          if (!silent) {
            const mainWindow = BrowserWindow.getFocusedWindow();
            dialog.showMessageBox(mainWindow, {
              type: 'info',
              title: 'No Updates',
              message: 'You\'re running the latest version.',
              buttons: ['OK'],
            });
          }
        }
      } catch (err) {
        console.error('[Updater] Error parsing update info:', err);
      }
    });
  }).on('error', (err) => {
    console.log('[Updater] Update check failed:', err.message);
  });
}

function isNewerVersion(latest, current) {
  const latestParts = latest.split('.').map(Number);
  const currentParts = current.split('.').map(Number);

  for (let i = 0; i < Math.max(latestParts.length, currentParts.length); i++) {
    const l = latestParts[i] || 0;
    const c = currentParts[i] || 0;
    if (l > c) return true;
    if (l < c) return false;
  }
  return false;
}

function showUpdateDialog(newVersion) {
  const mainWindow = BrowserWindow.getFocusedWindow();
  const downloadUrl = getDownloadUrl(newVersion);

  dialog.showMessageBox(mainWindow, {
    type: 'info',
    title: 'Update Available',
    message: `A new version (${newVersion}) is available.`,
    detail: 'Click "Download" to get the latest version.',
    buttons: ['Download', 'Later'],
    defaultId: 0,
  }).then(({ response }) => {
    if (response === 0) {
      console.log('[Updater] Opening download URL:', downloadUrl);
      shell.openExternal(downloadUrl);
    }
  });
}

module.exports = { setupAutoUpdater, checkForUpdates };
