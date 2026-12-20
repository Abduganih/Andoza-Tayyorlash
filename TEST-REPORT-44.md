# TikuvCAD 0.44.0 — Stage 44 test report

## Implemented
- CAD dart target now accepts closed `bezierPath` contours as well as polygons.
- Dart legs are selected directly on the Bezier curve using closest-point mapping (`segmentIndex`, `t`).
- CAD close action calls `closeDartOnBezierPath` and rejects invalid flattened contours.
- Original Bezier segments are stored in `dartClosure`; reopen restores those segments.
- Existing polygon dart workflow and locked Professional CAD layout are retained.
- Android WebView assets synchronized with tested source.

## Automated checks
- `npm test`: PASS
- `npm run check`: PASS
- Android packaged asset synchronization: PASS
- ZIP integrity: PASS (verified after packaging)

## Limitations
- The Bezier closure currently rotates a selected contour arc rigidly; it is not a complete production-grade dart-fold simulation.
- Tangent continuity at the join, apex containment, self-intersection robustness for complex curves, seam-allowance regeneration, and notch transfer after dart closure need further work.
- APK build, installation, and physical Android device testing were not performed.
- This release does not establish Optitex feature parity.
