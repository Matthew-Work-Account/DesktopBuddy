// Creates the frameless transparent overlay BrowserWindow anchored to the
// bottom-right corner of the primary display's work area. Click-through is
// enabled by default (setIgnoreMouseEvents true, forward true) and toggled
// off/on by renderer.js via IPC on mouseenter/mouseleave.

const { BrowserWindow, screen } = require("electron");
const path = require("path");

function createPetWindow() {
  const { workArea } = screen.getPrimaryDisplay();

  const width = 200;
  // 190px: sprite-wrapper(64) + streak + points + shop-btn + gaps + padding + ~30px bubble room.
  const height = 190;
  const margin = 16;

  const x = workArea.x + workArea.width - width - margin;
  const y = workArea.y + workArea.height - height - margin;

  const win = new BrowserWindow({
    width,
    height,
    x,
    y,
    transparent: true,
    frame: false,
    hasShadow: false,
    alwaysOnTop: false,
    resizable: false,
    skipTaskbar: true,
    backgroundColor: "#00000000",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      // webSecurity: false is required on Windows so Chromium does not apply
      // the file:// unique-origin policy when the renderer dynamically sets
      // img.src to local asset paths.  Without this flag, Chromium treats
      // each file:// URL as its own opaque origin and blocks the subresource
      // load, producing the empty "white outline box" symptom.
      // This window loads only trusted local files and has no network access,
      // so disabling webSecurity here carries no practical security risk.
      webSecurity: false,
    },
  });

  win.setIgnoreMouseEvents(true, { forward: true });

  return win;
}

module.exports = { createPetWindow };
