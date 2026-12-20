# Stage 65 — Women’s size-48 oversize blouse pattern

- Added a dedicated `48-razmer Oversize kofta` pattern option and one-tap measurement preset.
- Draft includes separate front and back bodice pieces without waist darts, a long sleeve, turned collar (stand + fall), and cuff.
- Preset inputs preserve the supplied body measurements: chest 96 cm (half 48), waist 80 cm (half 40), hip 104 cm (half 52), neck 38 cm (half 19), shoulder 13 cm, back width 37 cm (half 18.5), front chest width 35 cm (half 17.5), back length 40 cm, garment length 65 cm, sleeve length 60 cm, upper arm 32 cm (half 16), wrist 18 cm (half 9).
- Drafting ease applied: +20 cm at chest and +16 cm at waist/hip. Armhole depth uses the supplied/default 19 cm plus 2 cm model ease. Front length 43 cm and armhole depth 19 cm are starting standard values because the user did not provide them.
- The front/back armhole control points use the supplied front and back width measurements; sleeve cap is recalculated from those armhole curves.
- Seam allowance is not automatically applied to the full blouse outline; apply it with CAD Offset and verify a toile before production cutting.
- Tests: Stage 65 regression PASS; full `npm test` PASS; `npm run check` PASS.
- This is a first parametric draft, not a claim of Optitex parity or production-validated fit.
