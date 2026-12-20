# TikuvCAD — Stage 61 marker plaid (ekran) and fold (bukilgan detal) constraints

- Plaid: a piece may carry `plaid: {repeatX, repeatY, anchor}` (mm). Its anchor point is placed on the plaid grid, so pieces that share the same plaid repeat are matched to each other. `repeatY` is optional. Plaid pieces are not rotated. Invalid repeats or anchors are rejected.
- Fold: a piece may carry `fold: 'left'`. Its left edge is placed on the fabric's left edge, so it is cut as a half piece on the fold. Only `'left'` is accepted. Fold pieces are not rotated. The mirror doubling into the full garment piece is not done automatically.
- Placements report `plaidRepeat` and `fold`.
- Tests: plaid anchors land on the x and y grid; fold pieces touch x = 0; invalid repeat and invalid fold value are rejected.
- Android asset `nesting-engine.js` synced.
- `npm test`: PASS (37 checks). `npm run check`: PASS.

Limits: a plaid repeat is a single mm grid per piece. Stripe and check direction (matching across rotated pieces), plaid offset per fabric roll, and fold mirror-pair generation are not implemented.
