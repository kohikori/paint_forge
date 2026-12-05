# Paint Forge changelog

Each update is delivered as two zips:

- `paint-forge-vX.Y-changed.zip`: only the files that changed. Upload these to GitHub and let them replace
  the old ones.
- `paint-forge-vX.Y-full.zip`: every file, for a fresh setup or if anything gets out of step.

The version shows at the bottom of the app's Backup tab, so you can check which one is live.

## v1.21
- What went where: the "Add area" box now sits at the top of the editor, so there's no scrolling to
  the bottom to add an area. New areas still go at the end of the list, and the editor scrolls to
  them with their paint list open.

## v1.20
- Copy a scheme: the New scheme form has a "Start from" choice. Pick "Copy of …" to start with that
  scheme's paints, notes and what went where (not its photos), then adjust the paint list.
- What went where: split a scheme by part of the model (Greatcoat, Armour, Base…) and list each
  area's paints in the order you used them, with a role (Base, Shade, Highlight…) and an optional
  note. It shows as a fold-out section on the scheme, and it's included on the shared scheme card
  and in the copied paint list.

## v1.19
- Scheme photos: add photos of your finished models to any scheme. The first photo is the cover and
  shows at the top of the scheme; the rest sit in a strip under it. Tap any photo for a full-screen
  viewer (swipe or arrows) where you can set the cover, share or delete it (with Undo).
- Share button on each scheme, with three options: a scheme card (one image with the cover photo,
  name, notes and every paint with its swatch), all photos plus the paint list as text, or just
  the paint list copied to paste anywhere.
- Photos are stored on this device. Backups include them by default (untick the option on the
  Backup page for a smaller file), and importing a backup restores them.

## v1.18
- New app icon: the colour wheel now fills a stylised flame with three cream embers, replacing the
  anvil and paint drop.

## v1.17
- Phone filter row: Type, Colour, Owned and By hue are now four equal-width pills spanning the
  full width of the search box. Select sits directly under By hue at the same size, with the paint
  count beside it.

## v1.16
- Scheme notes: each scheme now shows its notes in their own box under the name (line breaks kept).
  Tap the box to edit, or "+ Add notes" if there aren't any yet.
- New Edit button on each scheme to change its name and notes.

## v1.15
- Phone fit, the real fix: the page wasn't wider than the screen, it was zoomed in. iPhone Safari zooms
  in when you tap a text box with text under 16px (the search box was 15px) and stays zoomed afterwards.
  All text boxes and drop-downs are now 16px, so tapping them no longer zooms the page.

## v1.14
- Phone layout: fixed the page being wider than the screen (the tab row couldn't shrink below its text,
  which pushed pages off-centre on iPhone). The page can no longer scroll sideways. Slightly wider side
  margins on phones.
- Schemes: each scheme has an "Edit paints" button (or "+ Add paints" when empty), and tapping a scheme's
  name does the same. It opens the Library with that scheme's paints ticked; tick or untick paints using
  search, filters, By hue or My Paints, then Save (or Cancel).
- Creating a new scheme takes you straight into choosing its paints.
- Changed: `index.html`, `app.js`, `styles.css`, `sw.js`, `CHANGELOG.md`

## v1.13
- Paint pop-up decluttered: removed the hex code, swatch source note, "Official swatch" tag, the source
  tag on each alternative, tone descriptions and the footnote. Kept the swatch, a one-line
  "Citadel Shade · Green", and the alternatives with "+ I own this".
- New footer pinned to the bottom of the pop-up: owned count, Add to scheme, To buy and a Done button
  (bottom right), always visible without scrolling.
- Changed: `index.html`, `app.js`, `styles.css`, `sw.js`, `CHANGELOG.md`

## v1.12
- Schemes: the × on each paint tile has a much larger (44 × 44) tap area in the tile's corner, so it's
  easy to hit. Removing a paint shows an Undo.
- Changed: `app.js`, `styles.css`, `sw.js`, `CHANGELOG.md`

## v1.11
- New **To Buy** tab: a shopping list grouped like store shelves (Citadel Base, Layer, Shade…, then
  other brands). Each Citadel paint lists its alternatives, and flags any you already own.
- Add to the list from a paint's details ("+ To buy"), Select mode ("To buy"), a scheme
  ("+ Add N unowned paints to To Buy"), or "+ Add" on the To Buy tab for any brand.
- "Got it" marks the paint owned and moves it to My Paints, with Undo. "Share list" sends or copies
  the list as text.
- Library tiles on the list show a "To buy" tag.
- Backup moved to a button in the header (next to the theme toggle) to make room for the new tab.
  Tab counts are now small badges.
- Changed: `index.html`, `app.js`, `styles.css`, `sw.js`, `README.md`, `CHANGELOG.md`

## v1.10
- Library toolbar is compact: search, then one row of small pills (Type, Colour, Owned, By hue), with
  Select on the right. On a phone everything fits without swiping and the paints start much higher up.
- Type and Colour filters are multi-select: tap a pill to open a panel, tick as many as you like, and the
  "Show N paints" button counts matches as you go. "Clear filters" appears next to the count when any
  filter is on.
- "By type / By hue" switch replaced by a single "By hue" toggle (off = grouped by type).
- Changed: `index.html`, `app.js`, `styles.css`, `sw.js`, `CHANGELOG.md`

## v1.9
- Library: "By type / By hue" switch next to Owned only. By hue shows every paint in one grid in
  colour-wheel order; the app remembers your choice.
- Letter badges (B, L, S, C, D) only show in By hue. By type hides them, except in the Metallic group,
  which mixes Base and Layer paints. The badge key shows only in By hue.
- Changed: `index.html`, `app.js`, `styles.css`, `sw.js`, `CHANGELOG.md`

## v1.8
- Library: "Owned only" and Select share one row under the filters.
- Version number shown on the Backup tab; this changelog added.
- Changed: `index.html`, `app.js`, `sw.js`, `styles.css`, `README.md`, `CHANGELOG.md`

## v1.7
- Schemes: paints grouped by type (Base, Layer, Shade, Contrast, Metallic, Dry, Other brands) and
  sorted by colour within each group.

## v1.6
- Schemes: paints shown in a wrapping grid; long names wrap inside their tiles.
- Selection bar fully hidden when not selecting.

## v1.5
- Drop-downs use an inset arrow.
- Service worker fetches the newest files when online, so updates show on the next reload.

## v1.4
- Scheme picker pop-up replaces the "Add to scheme" drop-down.
- Log paints from any brand, including one-tap "+ I own this" on alternatives.
- Select mode for adding many paints to a scheme at once.

## v1.3
- Pop-ups: fixed header with a clear close button, scrolling kept inside the box, bottom edge always visible.

## v1.2
- All files moved to the top level so the repo can be uploaded from a phone.

## v1.1
- Colour-wheel paint drop on an anvil as the app icon.

## v1.0
- First GitHub Pages version, split from the single HTML file.
