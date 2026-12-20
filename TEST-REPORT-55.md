# TikuvCAD — Stage 56 marker nap direction constraint

- Added per-piece `nap` option: `'one-way'` (or `true`) keeps a napped piece at 0° and disables its rotation; `'none'`/`false`/omitted keeps the previous behaviour. Any other value is rejected.
- Placements report `napped` so exported marker data shows the constraint.
- Regression coverage: free piece rotates to fit a narrow fabric; one-way napped piece does not rotate and fails to fit where rotation was needed; napped placements report `rotation: 0` and `napped: true`; invalid nap values throw.
- Synced `app/src/main/assets/www/nesting-engine.js` with `assets/nesting-engine.js`.
- `npm test`: PASS (32 checks). `npm run check`: PASS.

Limitations: this is a conservative nap rule (napped pieces are never rotated, including 180°). Fabric-width nap tolerance, mixed-direction nesting, plaid/stripe matching, fold and bundle constraints are not implemented. The Android APK was not compiled in this environment.
