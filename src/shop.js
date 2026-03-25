// shop.js - Shop window lifecycle management.
//
// Opens the shop as a separate BrowserWindow with full interactivity.
// A separate window is required because the main pet window uses
// setIgnoreMouseEvents for click-through and cannot host interactive UI. (ref: DL-003)
const { BrowserWindow } = require("electron");
const path = require("path");

let shopWindow = null;

// Creates and returns the shop BrowserWindow, or focuses the existing one
// if it is already open and not destroyed.
function createShopWindow() {
  if (shopWindow && !shopWindow.isDestroyed()) {
    shopWindow.focus();
    return shopWindow;
  }

  shopWindow = new BrowserWindow({
    width: 400,
    height: 500,
    resizable: false,
    title: "DesktopBuddy Shop",
    // alwaysOnTop ensures the shop window surfaces above other open windows on
    // Windows.  Without it the window is created but may appear behind the
    // user's active application, making it look as though nothing happened.
    alwaysOnTop: true,
    webPreferences: {
      preload: path.join(__dirname, "shop-preload.js"),
      contextIsolation: true,
      // Match the overlay window: disable webSecurity so that local asset
      // paths (idleSprite / spriteUrl values like "assets/cat-idle.png")
      // resolve correctly in the shop renderer on Windows.
      webSecurity: false,
    },
  });

  shopWindow.loadFile(path.join(__dirname, "shop.html"));
  shopWindow.on("closed", () => { shopWindow = null; });
  return shopWindow;
}

module.exports = { createShopWindow };
