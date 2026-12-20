# TikuvCAD 0.42.0 — Stage 42 test report

## Implemented
- Exact de Casteljau subdivision for cubic Bezier curves.
- Split for line and cubic Bezier segments with shared endpoint continuity.
- Rigid rotation of all available segment control points around a dart apex.
- Geometry source synchronized to Android WebView assets.

## Verification
- `npm test`
- `npm run check`
- Android/source geometry mirror equality
- ZIP integrity check

## Scope and limitations
These are geometry primitives for curve-aware dart work. They do not yet constitute a complete Bezier-path dart closure workflow: hit mapping, splitting at both legs, selecting the moving contour interval, joining the closed contour, seam allowance/notch regeneration, and CAD UI integration remain future work. Android APK build/device validation is not claimed.
