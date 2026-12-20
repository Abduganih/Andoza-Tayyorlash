# TikuvCAD 0.53.1 — Stage 54 marker fabric margins

- Added optional marker fabric edge/start/end reserves in millimetres: `marginLeftMm`, `marginRightMm`, `marginStartMm`, `marginEndMm`.
- Marker search now places all cutting contours inside the usable fabric window and shifts contours, grainlines and notches by the configured offsets.
- Returned marker metadata reports configured margins and usable width/length; total marker length includes the end reserve.
- Existing default behaviour remains unchanged when all margins are zero.
- Added regression coverage for offsets, usable width bounds, total length and invalid margin combinations.
- Synced `assets/nesting-engine.js` with the Android packaged web asset.
- `npm test`: PASS.
- `npm run check`: PASS.

Limitations: this is a practical marker safety-margin feature, not a claim of Optitex-equivalent industrial nesting. No fabric relaxation, nap matching, plaid/stripe matching, automatic bundle constraints, or global optimal nesting is implemented here.
