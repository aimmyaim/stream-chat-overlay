# StreamElements integration

StreamElements custom widgets only give you **HTML, CSS, JS, Fields and Data** —
there is no field for a URL. This widget works around that: it is a transparent
frame that loads the local overlay page from `http://127.0.0.1:4848/overlay`
inside StreamElements.

You keep every feature — presets, fonts, gradients, animations and the name
positioning lever — because the real overlay still runs from the local app.
Changes in the control panel appear inside StreamElements immediately.

## Setup

1. Start the app (`start.bat`) and leave it running.
2. In StreamElements, open your overlay and add **Static / Custom → Custom
   Widget**.
3. Open the widget settings and paste the files from this folder:

   | StreamElements tab | File |
   | --- | --- |
   | **HTML** | `widget.html` |
   | **CSS** | `widget.css` |
   | **JS** | `widget.js` |
   | **Fields** | `fields.json` (optional) |
   | **Data** | leave empty |

4. Drag the widget to cover the whole canvas (for example `1920 × 1080`) and
   position it at `0, 0`. The widget background is transparent, so it layers
   over your alerts and other widgets.
5. Save, then refresh the overlay in OBS (right-click the browser source →
   **Refresh page**).

## Notes

- **Same PC only.** The app listens on `127.0.0.1`, so StreamElements and OBS
  must run on the computer that runs `start.bat`.
- **Don't duplicate chat.** If you use this widget, remove StreamElements' own
  Twitch/TikTok chat widgets, or every message will appear twice.
- **Port changes.** If you edit `"port"` in `server/config.json`, update
  **Local server port** in the widget fields too.
- **Auto-recovery.** If the app starts after the overlay is already open,
  refresh the overlay in OBS (right-click the browser source → **Refresh
  page**). The widget also reloads itself when it can detect the server coming
  back, but StreamElements may block that check.
- **Offline notice.** The overlay reports its own connection, so a small
  "Chat overlay is not running" card appears when chat actually disconnects and
  disappears when it reconnects. Turn it off with the `hideOfflineNotice`
  field.
- **Demo messages.** Enable `demoMode` to render sample messages without being
  live.

## If the widget stays blank

Some Chromium builds block an `http://127.0.0.1` page inside StreamElements'
HTTPS overlay. If that happens:

1. Add a normal **OBS → Browser** source with
   `http://127.0.0.1:4848/overlay`.
2. Put it above your StreamElements browser source in the Sources list.

The result looks the same, and it is the most reliable setup. The StreamElements
widget is simply a convenience for people who want one browser source.
