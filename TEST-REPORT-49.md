# TikuvCAD 0.49.0 — Stage 49 test report

## Implemented
- Bezier notch anchors can now be stored as a segment index plus a parametric `t` value (0..1).
- On grading, the notch position is recalculated on the corresponding graded line/cubic segment rather than moved by the segment start-point delta.
- Polygon seam allowances are rebuilt from the graded contour.
- Bezier seam allowances are rebuilt from the graded path using the existing adaptive flattening/offset engine and validated as closed polygons.
- If rebuilding fails, the error is retained and the piece remains explicitly flagged; failed geometry is not silently exported.
- Multi-size DXF export now includes successful seam allowance contours on separate `SA_...` layers.
- Android WebView assets synchronized.

## Validation
- `npm test` — PASS
- `npm run check` — PASS
- Regression covers parametric Bezier notch movement and polygon seam allowance regeneration.
- ZIP integrity verified.

## Limitations
- Bezier seam allowance is a flattened polyline approximation, not exact analytic offset curves.
- Self-intersections, tight concave corners, and complex offset cleanup still require stronger topology handling and visual review.
- Sleeve-cap/armhole fit remains based on operator-supplied seam paths and measurements; no universal garment block is inferred.
- APK was not built or tested on a physical Android device.
- This stage does not establish Optitex feature parity.
