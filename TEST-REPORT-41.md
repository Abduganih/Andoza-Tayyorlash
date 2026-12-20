# TikuvCAD 0.41.0 — Stage 41 test report

## Implemented
- Added `closestPointOnCubic()` to calculate the nearest point on a cubic Bezier segment.
- Added `closestPointOnBezierPath()` for mixed line/cubic paths. It returns the projected point, distance, segment index, segment type, and local parameter `t`.
- The cubic search uses coarse sampling followed by bounded Newton refinement; line segments use exact segment projection.
- Synchronized the tested geometry engine into the Android WebView assets.
- Updated package version to 0.41.0 and Android versionCode to 41.

## Verification
- `npm test`: PASS
- `npm run check`: PASS
- Source/Android `geometry-core.js` synchronization: PASS (covered by regression tests)
- ZIP integrity: checked when packaged.

## Limitations
- This stage adds the geometric foundation for accurate Bezier hit-testing; the CAD dart UI still closes darts on polygon contours only.
- It does not yet split Bezier segments at dart legs, rotate Bezier control handles, or guarantee tangent continuity after dart closure.
- Android APK build, installation, and physical-device testing were not performed in this environment.
- This is a focused engineering increment, not Optitex feature parity.
