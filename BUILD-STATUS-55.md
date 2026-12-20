# TikuvCAD 0.53.2-preview2 — Stage 55 build pipeline

- Preserved the existing 0.53.2-preview2 Android project and its release-signing workflow.
- Added a separate debug APK workflow that does not require release keystore secrets.
- The debug workflow runs `npm test` and `npm run check`, installs Android SDK platform 35/build-tools 35.0.0, builds `:app:assembleDebug`, checks the package/version metadata, and uploads the APK artifact.
- Local verification: `npm test` PASS; `npm run check` PASS.
- Android APK compilation is not claimed as complete until GitHub Actions produces and verifies the artifact.

## Remaining Optitex-class capability gaps

The current source has working foundations for 2D CAD geometry, Bezier paths, piece metadata, seam allowance geometry, notch handling, DXF import/export, size grading checks and heuristic marker placement. These are not yet equivalent to a complete industrial apparel CAD suite.

Priority engineering work remains: robust interactive seam/notch editing and recalculation, validated measurement-driven grading rules, full marker constraints (nap, fold, plaid/stripe, bundle and fabric defects), reliable AAMA/ASTM exchange coverage, calibrated tiled PDF/plotter output, and physical fit/production validation. Do not label marker or pattern output production-ready without those tests.
