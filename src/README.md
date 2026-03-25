# src/ - Invisible Knowledge

Architecture decisions and invariants that are not derivable from reading the code alone.

## Invariants

### setIgnoreMouseEvents forward option

`window.js` initializes the main window with `setIgnoreMouseEvents(true, { forward: true })`.
The `{ forward: true }` option is required. Without it, `mouseenter` and `mouseleave` events
stop firing in the renderer, which breaks the hover-to-interact pattern entirely.

The pattern: `mouseenter` disables click-through so clicks reach the pet and shop button;
`mouseleave` re-enables click-through so the window does not block the desktop. This toggle
is managed per-window in `renderer.js` via IPC. Removing `forward: true` silently disables
hover detection with no other error signal.

### Uninstall DB path

The uninstall handler in `tray.js` deletes exactly one file:

```
app.getPath('userData') + '/desktopbuddy.db'
```

Never delete the `userData` directory itself or any other files within it. Other Electron
internals (session storage, GPU cache) share the same directory.

## Design Decisions

### Shop in a separate BrowserWindow

The shop runs in its own `BrowserWindow` rather than as a panel inside the overlay window.
The overlay window is click-through by default; a shop panel inside it would require disabling
click-through for the entire overlay whenever the shop is open, which breaks the pet display.

The cost of this separation: BrowserWindow instances do not share renderer state. When the
user equips a pet or hat in the shop, the main process sends a `pet:refreshDisplay` IPC event
to the overlay renderer so it re-fetches and redisplays the active pet and hat. Direct state
sharing across windows is not available in Electron.
