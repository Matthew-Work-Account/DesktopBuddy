// preload.js - IPC bridge exposing main-process APIs to the renderer.
// All methods forward via ipcRenderer.invoke to named IPC channels.
// The shop window uses a separate preload (shop-preload.js). (ref: DL-001)
// onRefreshDisplay subscribes to the pet:refreshDisplay push event from main.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopBuddy", {
  feed() {
    return ipcRenderer.invoke("pet:feed");
  },
  getState() {
    return ipcRenderer.invoke("pet:getState");
  },
  setIgnoreMouseEvents(ignore, options) {
    return ipcRenderer.invoke("pet:setIgnoreMouseEvents", ignore, options);
  },
  getPoints() {
    return ipcRenderer.invoke("pet:getPoints");
  },
  getUnlockedPets() {
    return ipcRenderer.invoke("pet:getUnlockedPets");
  },
  getUnlockedHats() {
    return ipcRenderer.invoke("pet:getUnlockedHats");
  },
  getActivePet() {
    return ipcRenderer.invoke("pet:getActivePet");
  },
  getActiveHat() {
    return ipcRenderer.invoke("pet:getActiveHat");
  },
  setActivePet(id) {
    return ipcRenderer.invoke("pet:setActivePet", id);
  },
  setActiveHat(id) {
    return ipcRenderer.invoke("pet:setActiveHat", id);
  },
  openShop() {
    return ipcRenderer.invoke("pet:openShop");
  },
  showContextMenu() {
    return ipcRenderer.invoke("pet:showContextMenu");
  },
  getShopItems() {
    return ipcRenderer.invoke("pet:getShopItems");
  },
  onRefreshDisplay(callback) {
    const handler = (_event, ...args) => callback(...args);
    ipcRenderer.on("pet:refreshDisplay", handler);
    return () => ipcRenderer.removeListener("pet:refreshDisplay", handler);
  },
  onTyping(callback) {
    ipcRenderer.on("pet:typing", () => callback());
  },
});
