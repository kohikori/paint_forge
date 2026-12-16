# Paint Forge changelog

Each update is delivered as two zips:

- `paint-forge-vX.Y-changed.zip`: only the files that changed. Upload these to GitHub and let them replace
  the old ones.
- `paint-forge-vX.Y-full.zip`: every file, for a fresh setup or if anything gets out of step.

The version shows at the bottom of the app's Backup tab, so you can check which one is live.

Version numbers: the second number goes up for new features (2.1, 2.2…), a third number for small
fixes and tweaks (2.1.1, 2.1.2…), and the first number only when the app changes direction (3.0).

## v2.5
- New Recipe PDF in each scheme's Share menu: a printable recipe in the style of the Krieg bases PDF, with the
  scheme notes, a paint list with Pro Acryl and Army Painter alternatives and "Have it" boxes (ticked for paints you
  own), then numbered steps for each area with checkboxes, and ruled lines for your own notes.
- New files: jspdf.umd.min.js (the PDF library, MIT licence) and cinzel.ttf (the title font).

## v2.4.3
- Export now opens the iPhone share sheet, so Save to Files is one tap away. Backups are named with the date
  (paint-forge-backup-2026-12-15.json), so older ones aren't overwritten.

## v2.4.2
- Smoother app icon: the flame's outline no longer has small kinks, and its underside is one round curve.

## v2.4.1
- Scheme files can now carry photos. Importing one adds its photos to the new scheme.

## v2.4
- Adding a paint (from To Buy or My Paints) now starts with a search box. Type a few letters to see
  matching paints from every brand, with swatches: your own paints, Citadel paints and the other-brand
  alternatives the app knows. Pick one and the brand, colour and colour family fill in.
- Picking a Citadel paint from To Buy adds that Citadel paint to the list. From My Paints it opens the
  paint. Picking one of your own paints from To Buy adds it to the list.
- No colour is pre-filled any more. The preview stays empty until you pick a paint or choose a colour,
  and Add stays greyed out until the paint has a name and a brand.
- "Add as a new paint" at the bottom of the list keeps what you typed for a paint the app doesn't know.

## v2.3
- Scheme files: Import on the Backup tab now recognises a scheme file and adds its schemes (with their
  paints, notes and What went where, plus any other-brand paints they need) alongside everything you
  already have. A normal backup file still replaces everything, as before.

## v2.2.3
- Paint data: Skrag Brown's Pro Acryl alternative is now Orange Brown. The old match, Golden Brown,
  is a pale tan and looked nothing like it in person.

## v2.2.2
- iPhone: the page starts below the status bar again, so the system's frosted blur no longer sits over
  the screen title.

## v2.2.1
- Library headings: the type badge is smaller and sits between the name and the count ("Base (B) 48").

## v2.2
- Library: "By hue" is gone; paints are always grouped by type (still in colour order within each).
- Each Library heading has its type badge beside it (B Base, L Layer, S Shade, C Contrast, D Dry,
  M Metallic).
- Select now sits in the filter row: Type, Colour, Owned, Select.

## v2.1.1
- Pop-ups (paint sheet, edit forms, filters, photos, share) now hold the page still behind them, so
  swiping inside one no longer scrolls the Library underneath. Closing it returns you to the same spot.

## v2.1
- The Library is about your collection now: "Add to scheme" is gone from the paint sheet, the Edit paint
  form and the Library's select bar. Build schemes from the Schemes page with "Edit paints".
- Paint sheet footer on one line: owned count, To buy (slate blue), Done.
- Edit paint buttons on one line: Delete, To buy (slate blue), Save paint.

## v2.0.2
- Edit paint: buttons back to their original colours (slate Add to scheme, orange Save, red Delete),
  with "+ To buy" in a mild green.

## v2.0.1
- Edit paint (other-brand paints): the buttons now line up like the paint sheet. "Add to scheme" and
  "+ To buy" sit side by side, with Delete on the left and Save at the bottom right.

## v2.0 (redesign)
- New look: the parchment palette and Cinzel headings, tidied up, with the flame icon and the current
  screen's name at the top.
- Bottom tab bar, like a native iPhone app: Library, My Paints, To Buy, Schemes. Only To Buy shows a
  count, since it's a to-do list.
- Paint lists show round swatches with the name and range, plus Owned / Alt owned / To buy tags. Select
  mode puts a tick circle on each row. On wider screens the list runs in two columns.
- Paint sheet: a big colour block with the paint's name on it, alternatives with "+ I own this", and a
  two-row footer (scheme and To Buy on top; owned count and Done below).
- Scheme cards: cover photo first, then the name with a paints / areas / photos line, a strip of the
  scheme's colours (tap it to open the paint list), notes, and What went where. The full paint list
  folds away under "Paints". "Delete scheme" moved into the Edit form and now has Undo.
- Everything else is unchanged: your paints, schemes, photos and backups carry straight over.

## v1.x summary (v1.0 to v1.21)
- v1.0 to v1.7: Citadel paint library with alternatives from other brands, owned paints, schemes,
  backups, offline install, and the network-first update fix.
- v1.8 to v1.13: multi-select, other-brand paints, sort by hue, multi-choice filters, the To Buy list
  with sharing, and Undo on removals.
- v1.14 to v1.17: tap into a scheme to edit its paints, scheme notes, the iPhone zoom fix, and the
  phone filter row.
- v1.18 to v1.21: the flame icon, scheme photos with sharing and the scheme card, copying schemes, and
  What went where.
