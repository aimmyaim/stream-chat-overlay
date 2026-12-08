# Stream Chat Overlay Studio

A local **Twitch + TikTok chat overlay for OBS** with a full styling studio.
Both chats merge into one transparent browser source, and every part of the
look — fonts, colors, gradients, name headers, spacing, blur, shadows and
animations — is customizable from a control panel.

![Control panel](docs/screenshot.png)

Everything runs on your PC at `127.0.0.1`. No accounts, no cloud, no telemetry,
and nothing is uploaded.

## Highlights

- **Twitch + TikTok in one feed** — anonymous Twitch IRC, TikTok LIVE connector.
- **13 ready-made presets** — Glass, Midnight, Frost, Neon Arcade, Bubblegum,
  Terminal, Comic Pop, Minimal, Candy, Sunset, Ocean, Retro Pixel and Miami.
- **16 font choices** — bundled locally so they work offline and look identical
  in OBS.
- **Separate name header** — show the username inline, as a header, a bubble, a
  full-width box, floating, or freely placed.
- **Continuous name positioning** — drag a 2D lever, fine-tune with X/Y sliders,
  or snap to one of 9 quick anchors. Arrow keys nudge the lever too.
- **Name styling** — custom color, opacity, background, border, radius, padding,
  prefix text, letter spacing, uppercase and role badges.
- **Deep color controls** — name color, name opacity, name background opacity,
  message background, gradients, borders, shadows, blur and text opacity.
- **Animation studio** — 11 enter animations and 5 exit animations with speed
  control.
- **Live preview + test messages** — style everything without going live.
- **Export / import styles** — save a look as JSON and reuse it later.
- **Portable Windows launcher** — `start.bat` downloads a local Node runtime on
  first run if Node is not installed.
- **GitHub-ready** — MIT licensed, release build script and release workflow
  included.

## Quick start (Windows 10/11, 64-bit)

1. Download the latest release zip from **Releases** (or clone the repository).
   Official release zips include a portable Node runtime, so there is nothing
   to install and no admin rights are needed.
2. Extract it anywhere you can write, such as `Documents\Stream Chat Overlay`.
   Avoid `C:\Program Files` because the app writes its settings next to itself.
3. Double-click **`start.bat`**.
   - The bundled `runtime\node` starts the app directly.
   - If you built from source without that folder, `start.bat` downloads a
     portable Node copy once.
   - If dependencies are missing, it installs them once into `server\node_modules`.
   - The control panel opens at `http://127.0.0.1:4848/control`.
4. Enter your **Twitch channel(s)** and **TikTok username(s)**, then click
   **Save & connect**.
5. In OBS: **Sources → + → Browser**, paste the overlay URL, press OK.

Overlay URL:

```
http://127.0.0.1:4848/overlay
```

> Keep the black server window open while you stream. Minimize it if you like.
> OBS must run on the same PC, because the app only listens on `127.0.0.1`.

## Quick start (macOS / Linux)

Install Node.js 20+ from [nodejs.org](https://nodejs.org/), then:

```bash
npm install --prefix server
./start.sh
```

Or:

```bash
node server/server.js
```

The control panel opens automatically. On headless systems, open
`http://127.0.0.1:4848/control` manually.

## OBS setup

- Add a **Browser** source.
- URL: `http://127.0.0.1:4848/overlay`
- Width/height: `500 × 1080` is a good starting size for a bottom-left chat
  column. You can also use your full canvas size and let the overlay fill it.
- The page background is transparent, so no custom CSS is needed.
- Leave **Shutdown source when not visible** off if you want messages to stay
  when you switch scenes.
- After changing overlay files, right-click the source → **Refresh page** if OBS
  is showing an old version.
- Add `?demo=1` to the URL to preview sample messages inside OBS.

## StreamElements

StreamElements custom widgets only accept HTML, CSS, JS, fields and data — there
is no URL box. You can still use this overlay by embedding it in a **Custom
Widget**, which acts as a transparent window onto the local overlay page.

1. In StreamElements, add a **Static / Custom → Custom Widget** to your overlay.
2. Open the widget settings and paste the files from `streamelements/`:

   | Tab | File |
   | --- | --- |
   | **HTML** | `streamelements/widget.html` |
   | **CSS** | `streamelements/widget.css` |
   | **JS** | `streamelements/widget.js` |
   | **Fields** | `streamelements/fields.json` (optional) |

   Leave **Data** empty.
3. Resize the widget to cover the full canvas (for example `1920 × 1080`) and
   place it at `0, 0`.
4. Keep the local app running on the same PC. Styling still happens in the
   control panel at `http://127.0.0.1:4848/control` and updates live.

The widget shows a small notice if the overlay loses its connection. If you
start the app after the overlay is already open, refresh the overlay in OBS.
Do not also add StreamElements' own Twitch/TikTok chat widgets, or messages will
appear twice.

If the widget stays blank, your Chromium build is blocking `http://127.0.0.1`
inside StreamElements' HTTPS page. In that case add the overlay URL as a normal
**OBS Browser source** above your StreamElements layer instead — the result looks
the same. See [streamelements/README.md](streamelements/README.md) for details.

## Make it yours

Appearance settings **auto-save** as you change them and update the live preview
instantly. Connection changes need **Save & connect** (or `Ctrl+Enter`).

### Presets

Pick a preset card to restyle the whole overlay. Presets change the look only;
your connections, message lifetime, max messages and event toggles stay put.
Use **Reset style** to return to the default Glass look.

### Name header

The **Name header** section is the big one:

- **Inline** — username sits before the message like classic chat.
- **Separate header** — username gets its own row above or below the message.
- **Bubble** — username becomes a rounded pill.
- **Box / banner** — username becomes a full-width bar.
- **Floating** — username is positioned inside the message area.
- **Outside / overhang** — username pill straddles the bubble's top edge and
  hangs outside it, like a tab.
- **Free / lever** — username can sit anywhere inside the message.

Use the 2D lever to place the name continuously. The nine quick anchors snap to
common spots, and the X/Y sliders fine-tune the exact spot. Moving the lever or
a slider switches the layout to **Free** — even from Inline — so the name can
sit anywhere inside the message. Arrow keys nudge the focused lever (hold Shift
for bigger steps, press Home to center). You can also control the name's color,
text opacity, background color and opacity, border, radius, padding, size,
weight, letter spacing, prefix (any text up to 4 characters) and role badges.

### Message style

- Background color + opacity, or a two-color gradient with angle.
- Text color and opacity.
- Border color, opacity and width.
- Corner radius, horizontal/vertical padding and backdrop blur.
- Shadow style: none, soft, glow or hard offset, with color and opacity.
- Message width: fit content, full width or fixed width.
- Stage padding and gap between messages.

### Text & motion

- Text size, weight, opacity, line height, alignment and text shadow.
- Enter animation: fade, slide, pop, zoom, blur, flip, bounce or none.
- Exit animation: fade, slide, scale, blur or none.
- Animation speed from 80ms to 1000ms.

### Message lifetime

**Keep messages** controls how long each message stays on screen, from 0 to 600
seconds. Tick **Keep messages on screen (never expire by age)** to keep messages
until newer ones push them out. The **Max messages** slider still caps how many
are visible, so the overlay never grows without limit.

### Export / import

**Export style** downloads the current overlay appearance as
`chat-overlay-style.json`. **Import style** loads it back. Styles do not include
your Twitch/TikTok connections or your optional API key.

## Twitch notes

- Read-only and anonymous. No login, OAuth, or token required.
- Enter one or more channels, comma-separated: `yourchannel, altchannel`.
- Works with any public channel.
- Subscriptions, resubs, gift subs, raids, and bits cheers show up as events.
- Twitch follows are not exposed over IRC, so Twitch follow alerts are not
  available. TikTok follows are.

## TikTok notes

- Enter `@yourname` (a full `tiktok.com/@yourname/live` URL also works).
- You must actually be live; before that the panel shows **Offline** and checks
  again every 60 seconds.
- Uses the unofficial `tiktok-live-connector` package. TikTok changes their
  internals occasionally, so if it stops working, update the dependency:

  ```bat
  runtime\node\npm.cmd install --prefix server tiktok-live-connector@latest
  ```

  On macOS/Linux:

  ```bash
  npm install --prefix server tiktok-live-connector@latest
  ```

- Gift alerts use the gift name that TikTok includes in each gift message, so no
  API key is needed for names. Extended gift metadata (extra catalog details) is
  fetched through a paid Euler Stream route, so the app leaves it off to keep the
  connection stable.
- If TikTok rate-limits the signing service, add an optional
  [Euler Stream](https://www.eulerstream.com/) API key in the panel. Free
  community limits are usually enough; a paid plan only raises limits.
- Automatic retries: offline checks every 60s, other errors back off up to
  2 minutes.

## Publish on GitHub

The repository is already set up for source distribution:

- `runtime/`, `server/node_modules/`, `server/config.json` and `dist/` are
  ignored.
- `server/config.example.json` is committed as a reference.
- `public/fonts/NOTICE.md` contains the font attribution.
- `LICENSE` is MIT.

Typical first push:

```bash
git init
git add .
git commit -m "Stream Chat Overlay Studio v2"
git branch -M main
git remote add origin https://github.com/YOUR_NAME/stream-chat-overlay.git
git push -u origin main
```

### Build a release zip

On Windows:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\build-release.ps1
```

This creates `dist\stream-chat-overlay-v2.0.0-win64.zip` with the app, public
files and `server\node_modules`. It also bundles `runtime\node` when present,
so the zip works offline. Use `-SourceOnly` to leave the runtime out.

### Automatic GitHub releases

`.github/workflows/release.yml` builds a portable Windows zip and attaches it to
a GitHub Release whenever you push a tag:

```bash
git tag v2.0.0
git push origin v2.0.0
```

## Project layout

```
chat-overlay/
  start.bat                 Windows launcher (auto-downloads Node if needed)
  start.sh                  macOS/Linux launcher
  package.json              npm scripts
  scripts/
    install-node.ps1        portable Node downloader
    build-release.ps1       release zip builder
  server/
    server.js               local HTTP + WebSocket server
    twitch.js               Twitch IRC reader
    tiktok.js               TikTok LIVE reader
    config.js               settings schema, validation and persistence
    config.example.json     reference defaults (safe to commit)
    config.json             your saved settings (ignored by git)
    package.json
  public/
    overlay.html/.css/.js   the transparent OBS overlay
    control.html/.css/.js   the styling studio
    fonts.css               bundled font faces
    fonts/                  local WOFF2 files + NOTICE.md
  streamelements/           custom widget files for StreamElements
  docs/                     screenshots
```

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Port 4848 already in use | Close the other copy, or change `"port"` in `server/config.json`, restart, and use the new URL in OBS. |
| `start.bat` cannot download Node | Check your connection, or install Node.js 20+ from nodejs.org and run it again. |
| TikTok stays Offline | You are not live yet, or the username is wrong. It retries every 60s. |
| TikTok shows a rate-limit error | Add an Euler Stream API key in the panel. |
| No Twitch messages | Check spelling (no `#` needed) and that the channel is public. |
| OBS shows an old overlay | Right-click the browser source → Refresh page. |
| Windows warns about the app | It is a local, unsigned launcher. Choose “More info → Run anyway” if you trust this folder. |
| Fonts look wrong in OBS | Make sure `public/fonts/` is next to `public/overlay.html`; do not move files around. |
| I lost my look | Use **Export style** regularly, or copy `server/config.json` somewhere safe. |

## Privacy

- The server binds to `127.0.0.1` only, so nothing on your network can reach it.
- Settings live in `server/config.json`. That file can contain your optional
  Euler Stream key — don't share it publicly.
- No analytics, no telemetry, no uploads.
- TikTok chat uses the unofficial `tiktok-live-connector`; review its behavior
  and terms before relying on it for a production stream.

## License

Code: MIT — see [LICENSE](LICENSE).

Bundled fonts: SIL Open Font License 1.1 — see
[public/fonts/NOTICE.md](public/fonts/NOTICE.md).
