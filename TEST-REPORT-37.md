# TikuvCAD Stage 37 Test Report

- Dart geometry: intake and angle calculated from apex and two legs.
- Dart closure rotation aligns the second leg with the first.
- Selected points rotate about apex; unselected points remain unchanged.
- Invalid zero-length legs and out-of-range point indices are rejected.
- Android WebView geometry core is byte-identical to source.

Run `npm test` and `npm run check` for the complete regression suite.
APK build/install/device testing is not performed in this environment.
