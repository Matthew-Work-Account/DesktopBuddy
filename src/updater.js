// updater.js - Auto-update via electron-updater and GitHub Releases.
//
// Checks for updates after a short delay, exposes state flag and callback
// so tray.js and main.js can show "Update Available" menu items.
const { app } = require("electron");
const { autoUpdater } = require("electron-updater");

let updateAvailable = false;
let updateCallback = null;

// Initializes the auto-updater. Skips entirely in dev mode (not packaged).
// Checks for updates after a 5-second delay to avoid blocking startup.
function initUpdater() {
  if (!app.isPackaged) return;

  autoUpdater.autoDownload = false;

  autoUpdater.on("update-available", () => {
    updateAvailable = true;
    if (updateCallback) updateCallback();
  });

  setTimeout(() => {
    autoUpdater.checkForUpdates().catch((err) => {
      console.error("Update check failed:", err.message);
    });
  }, 5000);
}

// Returns whether an update has been detected.
function isUpdateAvailable() {
  return updateAvailable;
}

// Register a callback that fires when an update is detected.
function onUpdateAvailable(cb) {
  updateCallback = cb;
}

// Downloads the update and restarts the app to install it.
function downloadAndInstall() {
  autoUpdater.on("update-downloaded", () => {
    autoUpdater.quitAndInstall();
  });
  autoUpdater.downloadUpdate().catch((err) => {
    console.error("Update download failed:", err.message);
  });
}

module.exports = { initUpdater, isUpdateAvailable, onUpdateAvailable, downloadAndInstall };
