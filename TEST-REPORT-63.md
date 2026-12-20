# TikuvCAD — Stage 63 tiled A4 PDF planner and 1:1 PDF writer

- Checked the existing print path: pattern SVGs use `cm` units, and the tiling in `app.js` assumes 19 × 27.7 cm printable pages with 0.5 cm overlap, which is consistent. Its PDF still depends on the browser print dialog being set to 100%.
- Added `planTiles(width, height, options)` to the geometry core. It returns the column and row counts and the tile origins in cm. Tests check that the tiles cover the whole drawing.
- Added `buildTiledPdf(paths, plan, options)`. It writes a PDF directly: A4 pages, 1 cm margins, coordinates converted from cm to pt at 72/2.54 pt per cm, a 5 cm check ruler, corner registration marks, and a page label (`TikuvCAD n/N (rR-cC)`). No browser scaling is involved.
- Tests: 40 × 60 cm drawing gives 3 × 3 = 9 tiles, a 5 cm segment becomes 170.079 pt at 1:1, every page has the A4 MediaBox, and every `xref` offset points at the start of its object. The label escaping is checked.
- Android asset `geometry-core.js` synced.
- `npm test`: PASS (39 checks). `npm run check`: PASS.

Not done: the CAD canvas (mm, from the workbench) is not yet connected to `buildTiledPdf` in the app UI; the existing app print button still uses the browser dialog; plotter calibration has not been measured on a real plotter.
