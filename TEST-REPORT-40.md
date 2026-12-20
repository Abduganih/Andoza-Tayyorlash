# TikuvCAD Stage 40 Test Report

- Added CAD canvas point-picking modes for apex, dart leg 1, dart leg 2 and moving contour vertices.
- Added nearest polygon-vertex hit testing and visible vertex markers while picking.
- Added moving-vertex toggle selection; dart leg 2 is kept in the moving set.
- Existing numeric input remains as fallback.
- Picked points are passed into stage-39 dart closure engine; close/reopen persists original contour.
- `npm test`: PASS.
- `npm run check`: PASS.
- Android packaged assets synchronized and asserted by regression tests.
- ZIP integrity: checked after packaging.
- APK build, installation and physical-device testing: NOT performed.
- Limitations: polygon-only, nearest-vertex picking; no Bezier handle continuity or curve splitting.
