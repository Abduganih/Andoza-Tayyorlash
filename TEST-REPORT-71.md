# Stage 71 — multi-notch transfer to cutting contour

- Added `mapNotchesToOffsetContour` to transfer a collection of notches from the sewing contour onto the corresponding per-edge offset cutting contour.
- Each transferred notch retains source edge and interpolation parameter, and receives a cutting-contour position and tangent angle.
- Added maximum source-distance validation and minimum spacing audit; invalid/too-close notches are rejected.
- Mirrored geometry engine into Android WebView assets.
- Regression tests cover multi-notch transfer, tangent metadata, spacing success and spacing rejection.

Validation: `npm test` PASS; `npm run check` PASS. This is a geometry API and regression-tested capability; full on-screen CAD interaction and physical cutting validation are not claimed by this stage.
