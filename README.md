# Paint Forge

A Citadel-first paint library for miniature painters. Look up any current Citadel paint, see its closest
alternatives in Army Painter Fanatic, Vallejo Game Color, Vallejo Model Color, Pro Acryl and Two Thin Coats,
log the paints you own, build schemes for each army or unit, and keep a To Buy list for the store.

It's a static site with no build step, so GitHub Pages can host it as-is, and it installs on a phone
like an app.

## Files

Everything sits at the top level, with no folders, so the whole app can be uploaded from a phone in one go.

```
index.html             Page markup
styles.css             All styling
paints.js              Paint data: one Citadel paint per line, with its alternatives
app.js                 App logic: library, My Paints, schemes, backup
cinzel.woff2           Cinzel display font
OFL-cinzel.txt         Cinzel's licence (SIL Open Font License 1.1)
icon.svg               Source artwork for the icons
icon-192.png           App icons
icon-512.png
icon-maskable-512.png
apple-touch-icon.png
manifest.webmanifest   Makes the site installable as an app
sw.js                  Service worker for offline use
README.md
CHANGELOG.md           Version history
```

## Publish on GitHub Pages

1. On GitHub, create a new **public** repository, for example `paint-forge`. Tick **Add a README file** so
   the repository isn't empty.
2. In the repository, tap **Add file → Upload files**, select every file in this folder at once, and tap
   **Commit changes**. When asked, replace the existing README.
3. Go to **Settings → Pages**. Under **Build and deployment**, set **Source** to *Deploy from a branch*,
   pick the `main` branch and the `/ (root)` folder, then **Save**.
4. After a minute or two the site is live at `https://<your-username>.github.io/paint-forge/`.

On a phone, GitHub's mobile site sometimes hides **Add file**. If it does, tap **⋯** or switch to the desktop
site from your browser menu.

## Install on your phone

- **iPhone:** open the site in Safari, tap **Share → Add to Home Screen**.
- **Android:** open the site in Chrome, tap **⋮ → Install app** (or *Add to Home screen*).

Once installed it opens full-screen and works offline.

## Your data

Owned paints and schemes are saved in the browser on each device, not in the repository, and they don't sync
between devices. Use **Export JSON** on the Backup page (the download icon in the header) regularly, and **Import JSON** to move your data to a new phone.
Clearing the browser's site data deletes it.

## Updating the app

Updates are numbered (v2.0, v2.1, v2.1.1, …) and listed in `CHANGELOG.md`. Each one comes as two zips:

- `paint-forge-vX.Y-changed.zip`: only the files that changed. Upload them and let them replace the old ones.
- `paint-forge-vX.Y-full.zip`: every file.

After uploading, wait a minute for GitHub Pages to publish, then reload the app. The Backup tab shows the
version that's live. The app fetches the newest files whenever you're online and falls back to the saved copy
offline.

When you change files yourself, bump `APP_VERSION` in `app.js` and `VERSION` in `sw.js` to the same number,
and add a line to `CHANGELOG.md`.

## Notes

Swatches and matches are approximate. Each alternative shows where the match came from: an official brand
chart, a measured colour distance (ΔE), or a community chart. Test a new paint on a spare model before
switching partway through an army.

Cinzel is © The Cinzel Project Authors and is used under the SIL Open Font License 1.1 (see `OFL-cinzel.txt`).
