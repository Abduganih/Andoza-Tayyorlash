# TikuvCAD Stage 39 Test Report

- CAD panel exposes apex X/Y, first/second leg indices, moving contour vertex list, close and reopen actions.
- Close action applies `closeDartByApex` to the selected polygon, rejects invalid geometry, and stores the original contour for exact restoration.
- Reopen action restores original contour points.
- Layer-lock checks are applied before geometry mutation.
- Undo/redo snapshots already include item geometry and preserve dart metadata.
- `npm test`: PASS.
- `npm run check`: PASS.
- Android source assets synchronized.
- APK build, installation and physical-device testing: NOT performed.
- Limitations: numeric vertex-index selection; polygon contours only; no Bezier handle continuity or automatic vertex picking.
