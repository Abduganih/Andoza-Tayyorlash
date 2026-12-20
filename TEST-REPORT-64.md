# TikuvCAD — Stage 64 CAD canvas to 1:1 A4 PDF

- Added `cadItemsToPdfPaths(items)`: converts CAD items (polygons, polylines, closed and open Bezier paths, lines and grainlines) from mm to cm, moves the drawing so its minimum corner is at 0, and returns the paths with the overall width and height in cm. Notch and point items are not exported to PDF.
- Added the "PDF chiqarish (1:1)" button next to "DXF chiqarish". It plans the A4 tiles with `planTiles`, writes the file with `buildTiledPdf`, and saves it through the same path as the DXF export (Android `saveFile` or a browser download). The status line reports the page count.
- Tests: 500 mm becomes 50 cm; a 50 cm drawing gives 3 A4 pages; empty input is rejected; the button is wired in the workbench source and present in `index.html`.
- Android assets synced: `geometry-core.js`, `cad-workbench.js`, `index.html`, `nesting-engine.js`, `app.js`.
- `npm test`: PASS (40 checks). `npm run check`: PASS.

Not done: the old browser-print "PDF" in `app.js` still exists alongside the new button; plotter calibration has not been measured on a real plotter; notch marks are not drawn on the PDF.
