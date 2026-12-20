# TikuvCAD — Stage 62 ASTM-style pattern DXF export

- Added `toAstmDxf(pieces)` to the geometry core. It writes a DXF R13 file (`$ACADVER AC1012`), one `BLOCK` per pattern piece, the piece placed with an `INSERT`, and classic `POLYLINE`/`VERTEX` entities, as the R13 format requires.
- Standard line classes as layers: `CUT` (outside cut line), `SEW` (seam line), `NOTCH`, `GRAIN` (grainline), `INTCUT` (internal cut-outs), `INTLINE` (internal lines). The layer names are our convention; ASTM D6673 describes the line types, not these names.
- Block names are sanitized (`A–Z a–z 0–9 _ -`, max 48 characters) and made unique when two pieces share an id.
- Round trip: the existing DXF importer reads the output back as polygons, a poly, lines (grainline and notch), and polygons for every piece.
- Tests: R13 header and no R2000 header; one BLOCK and one INSERT per piece; duplicate names become unique; layers present; POLYLINE used, not LWPOLYLINE; round trip keeps polygons; invalid outline and empty input are rejected.
- Android asset `geometry-core.js` synced.
- `npm test`: PASS (38 checks). `npm run check`: PASS.

Not done: PDF tiled/plotter output (step 4 of the plan); full AAMA/ASTM conformance (grade reference line, mirror line and drill-hole entities, the piece system text and the grade rule table file are not written); no check has been made against an external ASTM validator in this environment.
