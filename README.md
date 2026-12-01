# Paint Forge

A Citadel-first paint library for miniature painters. Look up any current Citadel paint, see its closest
alternatives in Army Painter Fanatic, Vallejo Game Color, Vallejo Model Color, Pro Acryl and Two Thin Coats,
log the paints you own, and build schemes for each army or unit.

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
between devices. Use **Backup → Export JSON** regularly, and **Import JSON** to move your data to a new phone.
Clearing the browser's site data deletes it.

## Updating the app

1. Edit the files, such as adding or correcting paints in `paints.js`.
2. Commit. GitHub Pages republishes within a minute or two.
3. Reload the app. It always fetches the newest files when you're online, and falls back to the
   saved copy when you're offline.

Bumping `VERSION` in `sw.js` isn't needed for updates to appear. Bump it when you add, remove or rename
files, so the offline copy is rebuilt cleanly.

## Notes

Swatches and matches are approximate. Each alternative shows where the match came from: an official brand
chart, a measured colour distance (ΔE), or a community chart. Test a new paint on a spare model before
switching partway through an army.

Cinzel is © The Cinzel Project Authors and is used under the SIL Open Font License 1.1 (see `OFL-cinzel.txt`).
