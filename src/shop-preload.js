// shop-preload.js - IPC bridge for the shop window renderer.
// Exposes shop-specific channels (shop:*) under window.desktopBuddy.
// Kept separate from the main preload.js so the shop window has no access
// to pet state IPC channels. (ref: DL-001, DL-003)
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopBuddy", {
  getShopItems() {
    return ipcRenderer.invoke("shop:getItems");
  },
  buyItem(type, id) {
    return ipcRenderer.invoke("shop:buyItem", type, id);
  },
  equipPet(id) {
    return ipcRenderer.invoke("shop:equipPet", id);
  },
  equipHat(id) {
    return ipcRenderer.invoke("shop:equipHat", id);
  },
  close() {
    return ipcRenderer.invoke("shop:close");
  },
});
