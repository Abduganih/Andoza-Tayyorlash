# TikuvCAD 0.51.0 — Stage 51 test report

- `npm test`: PASS
- `npm run check`: PASS
- Added regression coverage for front/back Bezier seam comparison across supplied sizes, tolerance matching, and duplicate-size rejection.
- Android packaged web assets synchronized from `assets/`.
- Android APK build/device test: NOT RUN in this environment.

## Scope
The production panel now accepts actual user-supplied Bezier armhole and sleeve-cap paths, base measurements, per-size measurements, and grading rules. It compares the graded path lengths per size and reports each seam pair separately.

## Limitations
Results depend on the correctness of the entered CAD paths and grading rules. The tool measures geometric path length; it does not automatically infer a garment block, ease preference, fabric behavior, or industrial fit approval.
