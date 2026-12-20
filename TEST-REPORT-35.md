# TikuvCAD 0.35.0 — Stage 35 test report

## Automated checks
- `npm test` — PASS
- `npm run check` — PASS
- Per-edge offset geometry: PASS (asymmetric 10/20/30/40 mm allowances)
- Zero allowance identity: PASS
- Allowance count mismatch: rejected
- Negative and >100 mm allowances: rejected
- Self-intersecting input contour: rejected
- Piece metadata link validation: PASS
- Generated cutting contour linked to one piece: source regression PASS
- Marker extraction skips generated child contour and uses linked contour: source regression PASS
- Undo/redo snapshots include CAD items and garment-piece metadata: source regression PASS
- Android packaged JS/HTML matches tested source: PASS

## Important limitations
- Per-edge offset currently uses miter joins; complex concave corners may be rejected if the result self-intersects.
- Bezier contours are flattened at 0.05 mm before offsetting; the offset is not an exact analytic Bezier offset.
- Notch locations are not yet projected from the seamline onto the outer cutting edge.
- APK build/install and physical Android device tests were not run in this workspace.
- This stage does not establish Optitex compatibility or industrial production readiness.
