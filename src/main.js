// main.js - Electron main process: app lifecycle, IPC handlers, tray, and shop window.
// Coordinates database, keystroke tracking, shop window, and tray icon.
// Each feature lives in its own module per the CommonJS/IPC expansion pattern. (ref: DL-001)
const { app, ipcMain, Menu } = require("electron");
const path = require("path");
const { createPetWindow } = require("./window");
const {
  getDb,
  recordFeed,
  getFeedDates,
  getPoints,
  addPoints,
  getUnlockedPets,
  getUnlockedHats,
  unlockPet,
  unlockHat,
  getActivePet,
  getActiveHat,
  setActivePet,
  setActiveHat,
  closeDb,
} = require("./database");
const { isWeekday, toDateString, getStreakInfo } = require("./streak");
const { calculateFeedPoints, spendPoints } = require("./points");
const { start: startKeystrokes, stop: stopKeystrokes, setKeystrokeCallback } = require("./keystroke");
const { createShopWindow } = require("./shop");
const { createTray } = require("./tray");
const { getPetRegistry, getHatRegistry } = require("./pets");
const { initUpdater, isUpdateAvailable, downloadAndInstall } = require("./updater");

let mainWindow;

app.whenReady().then(() => {
  mainWindow = createPetWindow();
  mainWindow.loadFile(path.join(__dirname, "index.html"));
  createTray(mainWindow);
  initUpdater();
  startKeystrokes();

  // Debounced typing notification: fire at most once per 400 ms so the
  // renderer hop animation isn't spammed on every single keystroke.
  let typingDebounce = null;
  setKeystrokeCallback(() => {
    if (typingDebounce) return;
    typingDebounce = setTimeout(() => { typingDebounce = null; }, 400);
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send("pet:typing");
    }
  });
});

app.on("before-quit", () => {
  stopKeystrokes();
  closeDb();
});

ipcMain.handle("pet:feed", () => {
  try {
    const today = new Date();
    if (!isWeekday(today)) {
      return { success: false, error: "feeding_weekend" };
    }

    const dateStr = toDateString(today);
    const result = recordFeed(dateStr);
    const alreadyFed = result.changes === 0;

    const feedDates = getFeedDates();
    const streakInfo = getStreakInfo(feedDates);

    if (!alreadyFed) {
      const pts = calculateFeedPoints(streakInfo.currentStreak);
      if (pts > 0) {
        addPoints(pts, "feed");
      }
    }

    return { success: true, alreadyFed, ...streakInfo };
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:getState", () => {
  try {
    const feedDates = getFeedDates();
    return getStreakInfo(feedDates);
  } catch (err) {
    return { error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:setIgnoreMouseEvents", (event, ignore, options) => {
  try {
    if (mainWindow) {
      mainWindow.setIgnoreMouseEvents(ignore, options || {});
    }
  } catch (err) {
    return { success: false, error: "ipc_error", message: err.message };
  }
});

ipcMain.handle("pet:getPoints", () => {
  try {
    return getPoints();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:getUnlockedPets", () => {
  try {
    return getUnlockedPets();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:getUnlockedHats", () => {
  try {
    return getUnlockedHats();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:getActivePet", () => {
  try {
    return getActivePet();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:getActiveHat", () => {
  try {
    return getActiveHat();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

// Verifies the pet is unlocked before switching and pushes pet:refreshDisplay
// to the renderer so it re-fetches active pet/hat without a page reload.
function doSetActivePet(petId) {
  const unlocked = getUnlockedPets();
  if (!unlocked.includes(petId)) {
    return { success: false, error: "not_unlocked" };
  }
  setActivePet(petId);
  if (mainWindow) mainWindow.webContents.send("pet:refreshDisplay");
  return { success: true };
}

// Verifies the hat is unlocked (or is "none") before switching.
function doSetActiveHat(hatId) {
  const unlocked = getUnlockedHats();
  if (hatId !== "none" && !unlocked.includes(hatId)) {
    return { success: false, error: "not_unlocked" };
  }
  setActiveHat(hatId);
  if (mainWindow) mainWindow.webContents.send("pet:refreshDisplay");
  return { success: true };
}

ipcMain.handle("pet:setActivePet", (event, petId) => {
  try {
    return doSetActivePet(petId);
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:setActiveHat", (event, hatId) => {
  try {
    return doSetActiveHat(hatId);
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("pet:showContextMenu", () => {
  const visible = mainWindow && mainWindow.isVisible();
  const template = [];

  if (isUpdateAvailable()) {
    template.push({
      label: "Update Available — Install Now",
      click: () => downloadAndInstall(),
    });
    template.push({ type: "separator" });
  }

  template.push(
    {
      label: "Open Shop",
      click: () => createShopWindow(),
    },
    {
      label: visible ? "Hide Pet" : "Show Pet",
      click: () => {
        if (mainWindow) {
          if (mainWindow.isVisible()) mainWindow.hide();
          else mainWindow.show();
        }
      },
    },
    { type: "separator" },
    { label: "Quit", click: () => app.quit() },
  );

  const menu = Menu.buildFromTemplate(template);
  menu.popup({ window: mainWindow });
});

ipcMain.handle("pet:openShop", () => {
  try {
    createShopWindow();
  } catch (err) {
    return { success: false, error: "ipc_error", message: err.message };
  }
});

// Builds the full shop payload: registry items merged with ownership, affordability,
// and equipped state, so the shop renderer is stateless. (ref: DL-003)
function buildShopPayload() {
  const pets = getPetRegistry();
  const hats = getHatRegistry();
  const unlockedPets = getUnlockedPets();
  const unlockedHats = getUnlockedHats();
  const balance = getPoints();
  const activePet = getActivePet();
  const activeHat = getActiveHat();
  return {
    pets: pets.map((p) => ({
      id: p.id,
      name: p.name,
      cost: p.cost,
      description: p.description,
      frames: p.frames,       // renderer.js uses frames[state] for sprite animation
      idleSprite: p.idleSprite, // shop.html uses idleSprite for item previews
      owned: unlockedPets.includes(p.id),
      affordable: balance >= p.cost,
      equipped: p.id === activePet,
    })),
    hats: hats.map((h) => ({
      id: h.id,
      name: h.name,
      cost: h.cost,
      description: h.description,
      sprite: h.sprite,       // renderer.js uses sprite + offsetX/Y for hat overlay
      offsetX: h.offsetX,
      offsetY: h.offsetY,
      spriteUrl: h.spriteUrl, // shop.html uses spriteUrl for item previews
      owned: unlockedHats.includes(h.id) || h.id === "none",
      affordable: balance >= h.cost,
      equipped: h.id === activeHat,
    })),
    balance,
  };
}

ipcMain.handle("pet:getShopItems", () => {
  try {
    return buildShopPayload();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("shop:getItems", () => {
  try {
    return buildShopPayload();
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("shop:buyItem", (event, type, id) => {
  try {
    if (!['pet', 'hat'].includes(type)) {
      return { success: false, error: 'invalid_type' };
    }

    const registry = type === "pet" ? getPetRegistry() : getHatRegistry();
    const item = registry.find((i) => i.id === id);
    if (!item) return { success: false, error: "not_found" };

    const unlocked = type === "pet" ? getUnlockedPets() : getUnlockedHats();
    if (unlocked.includes(id)) return { success: false, error: "already_owned" };

    const balance = getPoints();
    if (balance < item.cost) {
      return { success: false, error: "insufficient_points", balance };
    }

    const db = getDb();
    const purchase = db.transaction(() => {
      spendPoints(item.cost);
      if (type === 'pet') unlockPet(id);
      else unlockHat(id);
    });
    purchase();

    return { success: true, balance: balance - item.cost };
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("shop:equipPet", (event, id) => {
  try {
    return doSetActivePet(id);
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("shop:equipHat", (event, id) => {
  try {
    return doSetActiveHat(id);
  } catch (err) {
    return { success: false, error: "db_error", message: err.message };
  }
});

ipcMain.handle("shop:close", (event) => {
  try {
    const win = require("electron").BrowserWindow.fromWebContents(event.sender);
    if (win) win.close();
  } catch (err) {
    return { success: false, error: "ipc_error", message: err.message };
  }
});

