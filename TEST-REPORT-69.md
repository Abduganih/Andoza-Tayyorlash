# Stage 69 — 48 Oversize seam allowance schedule

- Added a seam-allowance schedule for the 48-size women's oversize blouse: front, back, sleeve, turned collar and cuff.
- Schedule values are in millimetres: standard joining seams 10 mm, neckline/collar edges 7 mm, hem folds 30 mm, and specified fold edges 0 mm.
- The schedule is displayed in the pattern check panel.
- Explicitly marked as a cutting-planning reference only: these values are **not yet applied as offset geometry**. Fabric, construction method and production requirements must be confirmed before cutting.
- Regression test confirms the schedule data, fold allowances, warning, and app integration.
- `npm test`: PASS, including Stage 69 and prior regression suite.
- `npm run check`: PASS for source and Android-packaged JavaScript assets.
