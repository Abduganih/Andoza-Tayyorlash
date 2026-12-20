# TikuvCAD — Stage 58 notch snapping to parent contour

- Added `snapToContour(point, contourPoints)` to the geometry core. It projects a point onto the nearest contour edge and returns the snapped point, the edge index, the parameter `t`, the distance and the edge angle.
- Dragging a notch that belongs to a closed polygon or Bezier contour (`parentPieceId`) now keeps it on the nearest edge and updates its angle to that edge. Notches without a live parent move freely, as before.
- Regression coverage: bottom and left edge projection, edge angle, invalid contour and invalid coordinates, and source wiring of the drag path.
- Android assets `geometry-core.js` and `cad-workbench.js` synced with the source.
- `npm test`: PASS (34 checks). `npm run check`: PASS.

Not yet done: dragging a seam line and recalculating its seam allowance interactively; notch snapping on Bezier curves is by flattened polyline (0.05 mm tolerance), not exact curve parameter.
