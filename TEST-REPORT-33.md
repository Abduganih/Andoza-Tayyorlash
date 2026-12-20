# TikuvCAD 0.33.0 — 33-bosqich sinov hisoboti

## Yangi imkoniyatlar
- CAD qatlam panelida joriy chizish qatlamini tanlash.
- Yangi geometriya obyektlari faol qatlamga biriktiriladi.
- Qulflangan qatlamga yangi obyekt chizish bloklanadi.
- Joriy qatlam nomi o'zgartirilsa, tanlov yangi nomga ko'chadi.
- Joriy qatlam o'chirilsa, boshqa mavjud qatlam tanlanadi.
- JSON loyiha eksportida `activeLayer` va `hiddenLayers` saqlanadi.
- JSON loyiha ochilganda `activeLayer` va `hiddenLayers` qayta tiklanadi.
- DXF importida manba qatlamining yashirin holati TikuvCAD qatlam ko'rinishiga o'tkaziladi.
- Android WebView asseti tekshirilgan CAD workbench bilan aynan bir xil.

## Tekshiruvlar
- `npm test` — PASS.
- `npm run check` — PASS.
- 33-bosqich regressiya tekshiruvlari — PASS.
- Android WebView CAD asset sync — PASS.

## Bajarilmagan sinovlar
- Gradle orqali APK yig'ish ushbu ish muhitida bajarilmadi.
- APKni Android telefonga o'rnatish va sensorli UI sinovi bajarilmadi.
- DXF ko'rinishini Optitex/Modaris/Gerber bilan tashqi almashuv sinovi bajarilmadi.

## Cheklovlar
- Joriy qatlam mexanizmi 2D geometriya yaratish oqimiga tegishli; bu hali to'liq garment-piece data model emas.
- Android build workflow GitHub Actions da ishga tushirilishi kerak.
- Marker algoritmi hali sanoat global optimum nesting emas.
