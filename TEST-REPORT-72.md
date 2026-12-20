# Stage 72 — CAD marker export integration for transferred notches

- Integrated the Stage 71 batch `mapNotchesToOffsetContour` API into the CAD closed-contour/marker-piece export path.
- Notches on pieces with a separate seam-allowance cutting contour are now transferred as a batch, with an 8 mm source-distance limit and 5 mm minimum spacing audit.
- Exported notch records retain source edge and interpolation metadata during mapping; marker consumers receive the mapped position and tangent angle.
- Invalid or too-close transferred notches now stop marker contour extraction instead of silently exporting potentially misleading notch positions.
- Kept the non-offset contour path unchanged and synchronized the Android WebView asset.

Validation: `npm test` and `npm run check` PASS. This integrates the geometry API into marker-piece extraction; it does not claim a complete interactive notch editor or physical cutting validation.
