# TikuvCAD — Stage 59 seam allowance recalculation after contour edits

- Added `rebuildSeamAllowancePoints(contour, edgeAllowances, miterLimit)` to the geometry core. It offsets the contour by the stored per-edge allowances and returns `{ok, points}`, or `{ok:false, reason}` when the edge count changed, an allowance is invalid, or the offset is not a valid polygon.
- When a closed polygon or Bezier contour is dragged, its linked seam-allowance polygon is recalculated from the stored edge allowances. If that is not possible, the seam polygon is marked `stale` and the status line says why.
- Rotate and mirror transforms also recalculate the linked seam allowance.
- Tests: uniform 10 mm offset of a 100 mm square gives a 120×120 mm outer contour (outward offset); a changed edge count is rejected; a negative allowance is rejected; the UI wiring is pinned by source checks.
- Android assets `geometry-core.js` and `cad-workbench.js` synced.
- `npm test`: PASS (35 checks). `npm run check`: PASS.

Not yet done: seam line (chok chizig'i) as a separate item moved without its contour; rebuilding notches that sit on the seam allowance; vertex-level drags that do not go through `onUp`.
