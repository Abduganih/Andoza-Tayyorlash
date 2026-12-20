# TikuvCAD — Stage 60 grade coefficients fitted from sample sizes

- Added `fitGradeRule(basePoint, baseMeasurements, samples, keys)` to the geometry core. Given a base point and several sample sizes (each with measurements and the point position), it fits X and Y grade coefficients per measurement by least squares and returns `{rule, residual, sampleCount}`. The rule has the same shape as the existing `vertexRules` (`{x:{key:c}, y:{key:c}}`), so it can be used directly in `gradePatternPiecesByMeasurements`.
- Needs at least as many samples as keys. Measurements that vary together (collinear samples) are rejected with a clear message instead of returning an unreliable coefficient.
- Tests: independent samples recover X = 0.25·bust and Y = 0.5·height; unrelated coefficients are ~0; residuals are ~0; collinear samples are rejected; too few samples are rejected.
- Android assets `geometry-core.js` synced.
- `npm test`: PASS (36 checks). `npm run check`: PASS.

Not yet done: UI for entering sample sizes and applying the fitted rule; fitting with noisy real measurements (no tolerance model yet); fitting from Bezier control points (only anchor points are fitted here).
