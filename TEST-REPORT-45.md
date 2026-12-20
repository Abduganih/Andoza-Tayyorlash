# TikuvCAD 0.45.0 — Stage 45 test report

## Changes
- After dart closure/reopening, linked notches are remapped by normalized contour arc-length position from the prior contour to the new contour.
- Notches that were more than 12 mm from the prior contour receive an audit warning marker in metadata for manual review.
- A previously generated seam-allowance polygon is invalidated and removed when the source dart geometry changes; its allowance settings remain on the piece so the operator can regenerate the cutting contour.
- Existing CAD layout and controls are retained.

## Verification
- `npm test`: PASS
- `npm run check`: PASS
- Android WebView JavaScript assets synchronized: PASS
- ZIP integrity: PASS (verified after packaging)

## Limitations
- Notch remapping uses normalized perimeter position, an approximation rather than semantic edge correspondence. Operators must inspect notches after large dart changes.
- Seam allowance is invalidated, not silently regenerated. The operator must apply seam allowance again and inspect corners/joins.
- No APK build, install, or physical-device test was performed in this environment.
- This does not establish Optitex feature parity.
