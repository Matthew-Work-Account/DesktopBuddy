# DesktopBuddy

Electron desktop overlay: a pixel-art virtual pet that lives in the corner of
your screen. Feed it on weekdays, earn points through typing, unlock new pets
and hats from the shop.

## Architecture

| File | Role |
|------|------|
| `src/main.js` | Electron main process, IPC handlers, app lifecycle |
| `src/renderer.js` | Overlay UI: sprite rendering, state display, event wiring |
| `src/database.js` | SQLite persistence (better-sqlite3) |
| `src/points.js` | Point calculation: feed formula and keystroke formula |
| `src/keystroke.js` | Global keystroke tracking via uiohook-napi |
| `src/pets.js` | Pet/hat registry loader (reads assets/pets.json, assets/hats.json) |
| `src/shop.js` | Shop BrowserWindow lifecycle |
| `src/tray.js` | System tray icon and context menu |
| `src/streak.js` | Weekday-streak calculation |
| `src/window.js` | Main overlay BrowserWindow creation |
| `src/preload.js` | IPC bridge for overlay window |
| `src/shop-preload.js` | IPC bridge for shop window |

## Points Economy

**Feeding** awards `base(10) * min(streak, 20)` points per feed event.
A 5-day streak yields 50 pts; streak caps at 20 for multiplier purposes.

**Keystrokes** use a logarithmic curve to prevent macro farming:
```
hourly_pts = floor(5 * log2(1 + keystrokes_this_hour / 50))
```
At 50 keys/hr: ~5 pts. At 500 keys/hr: ~17 pts. At 5000 keys/hr: ~33 pts.
Daily soft cap: 200 pts. Normal typing (~6-8 hrs active) reaches the cap.

## Adding Pets and Hats

No code changes required. Add a new entry to:
- `src/assets/pets.json` — id, name, cost, description, and frame filenames
- `src/assets/hats.json` — id, name, cost, description, sprite filename, offsetX/Y

Then add the corresponding PNG sprites to `src/assets/`. Use
`src/assets/generate_sprites.py` to generate placeholder sprites.

## Key Design Decisions

**Shop as separate window (DL-003):** The overlay uses `setIgnoreMouseEvents`
for click-through. Interactive UI requires a standard BrowserWindow.

**uiohook-napi for keystrokes (DL-004):** Captures OS-level events when the
app is not focused. Requires Accessibility API permission on macOS and X11 on
Linux (Wayland not supported). Degrades gracefully if the native addon fails
to load.

**Single SQLite database (DL-006):** All state lives in
`app.getPath('userData')/desktopbuddy.db`. Tables are created via
`CREATE TABLE IF NOT EXISTS` — no migration tooling needed.

## Development

```bash
npm install          # installs deps and runs electron-rebuild for native addons
npm start            # launches the app
```

To regenerate pixel-art sprites:
```bash
python3 src/assets/generate_sprites.py
```

## Uninstall

Open the system tray icon -> Uninstall. This deletes `desktopbuddy.db` and
quits the app. Remove the application binary manually afterward.
