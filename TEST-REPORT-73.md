# TikuvCAD Stage 73 — editable notch length

- Added per-notch `lengthMm` property, default 5 mm for legacy projects.
- CAD selection panel exposes notch length input (1–20 mm); changes update the selected notch.
- Canvas and SVG rendering use the stored length.
- DXF R2000 export uses the stored length and rejects out-of-range values.
- 1:1 PDF path conversion now includes notch marks as line paths.
- Android packaged `cad-workbench.js`, `geometry-core.js`, and `index.html` are synchronized with source assets.

## Validation

- `npm test`: PASS, including Stage 73 DXF and PDF geometry checks.
- `npm run check`: PASS.
- APK: not built or device-tested in this environment.
