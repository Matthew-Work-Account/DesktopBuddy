// tray.js - System tray icon and context menu.
//
// Provides Hide/Show Pet, Open Shop, Uninstall, and Quit actions.
// Uninstall only deletes the known database file within userData; no parent
// directories are removed and a confirmation dialog is shown first. (ref: R-004)
const { Tray, Menu, app, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const { closeDb, resetProgress } = require("./database");
const { isUpdateAvailable, downloadAndInstall, onUpdateAvailable } = require("./updater");

let tray = null;

// Confirms with the user and, if confirmed, deletes the database file and quits. (ref: R-004)
async function handleUninstall(mainWindow) {
  // Only deletes desktopbuddy.db; never deletes the userData directory. (ref: R-004)
  const { response } = await dialog.showMessageBox({
    type: "warning",
    buttons: ["Cancel", "Uninstall"],
    defaultId: 0,
    cancelId: 0,
    title: "Uninstall DesktopBuddy",
    message: "This will delete all your pet data and points. Are you sure?",
  });
  if (response === 1) {
    const dbPath = path.join(app.getPath("userData"), "desktopbuddy.db");
    closeDb();
    try { fs.unlinkSync(dbPath); } catch (e) { console.error(e.message); }
    app.quit();
  }
}

// Creates the system tray icon and attaches the context menu.
// buildMenu() is called after each hide/show toggle to reflect updated label.
function createTray(mainWindow) {
  const iconPath = path.join(__dirname, "assets", "tray-icon.png");
  tray = new Tray(iconPath);
  tray.setToolTip("DesktopBuddy");

  function buildMenu() {
    const visible = mainWindow.isVisible();
    const template = [];

    if (isUpdateAvailable()) {
      template.push({
        label: "Update Available — Install Now",
        click: () => downloadAndInstall(),
      });
      template.push({ type: "separator" });
    }

    template.push({
        label: visible ? "Hide Pet" : "Show Pet",
        click: () => {
          if (mainWindow.isVisible()) mainWindow.hide();
          else mainWindow.show();
          tray.setContextMenu(buildMenu());
        },
      },
      {
        label: "Open Shop",
        click: () => {
          const { createShopWindow } = require("./shop");
          createShopWindow();
        },
      },
      { type: "separator" },
      {
        label: "Reset Progress",
        click: async () => {
          const { response } = await dialog.showMessageBox({
            type: "warning",
            buttons: ["Cancel", "Reset"],
            defaultId: 0,
            cancelId: 0,
            title: "Reset Progress",
            message: "This will reset all points, feeds, streaks, and unlocked items. Are you sure?",
          });
          if (response === 1) {
            resetProgress();
            if (mainWindow && !mainWindow.isDestroyed()) {
              mainWindow.webContents.send("pet:refreshDisplay");
            }
          }
        },
      },
      {
        label: "Uninstall",
        click: () => handleUninstall(mainWindow),
      },
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    );

    return Menu.buildFromTemplate(template);
  }

  tray.setContextMenu(buildMenu());
  onUpdateAvailable(() => tray.setContextMenu(buildMenu()));
  return tray;
}

module.exports = { createTray };
