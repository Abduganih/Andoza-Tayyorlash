# TikuvCAD 0.36.0 — Stage 36 test report

## Implemented
- Transfer notch positions from the original seamline to the corresponding generated cutting contour.
- Preserve the notch's fractional position along its source edge and calculate the cutting-edge tangent angle.
- Marker data (including DXF marker export) now receives transferred notch coordinates when a seam allowance contour exists.
- Original CAD notch coordinates remain on the seamline; transfer is applied to marker output only.
- Android WebView JavaScript assets synchronized with the tested web assets.

## Automated checks
- `npm test` — PASS.
- `npm run check` — PASS.
- Regression cases cover top and right edges, fractional position, tangent angle, distant-notch rejection and mismatched contour rejection.
- Android packaged JS assets are checked for exact synchronization by regression tests.

## Limitations
- The transfer uses corresponding vertex/edge indices. It is not a general-purpose nearest-curve correspondence algorithm for independently edited contours.
- Bezier paths are flattened for polygon operations; analytic curve offsets are not implemented.
- Notch shape depth/width and seamline-to-cutting-line notch construction are not yet a complete industrial notch system.
- APK was not compiled or installed in this environment; physical-device testing remains outstanding.
- This is not a claim of Optitex feature parity or file-format certification.
