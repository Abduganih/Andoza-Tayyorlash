# TikuvCAD 0.30.0 — 30-bosqich sinov hisoboti

## O‘zgargan qismlar
- `assets/geometry-core.js`: DXF TABLES/LAYER importi, item.layer metama’lumoti, qatlam rang/linetype/visible eksporti.
- `assets/cad-workbench.js`: qatlam jadvalini CAD state, JSON/localStorage va DXF eksporti orasida uzatish.
- `app/build.gradle.kts`: versionCode 30, versionName 0.30.0.
- `.github/workflows/build-apk.yml`: APK artefakt nomi 0.30.0.
- `app/src/main/assets/www/*.js`: sinovdan o‘tgan manba fayllar bilan sinxron.

## Natijalar
- `npm test` — PASS.
- `npm run check` — PASS.
- DXF LAYER jadvali importi — PASS.
- ACI rang va yashirin qatlam holati — PASS.
- Geometriya entity layer assignment — PASS.
- DXF layer export/import round-trip — PASS.
- Android packaged JS synchronization — PASS.

## Sinovdan o‘tmagan
- Android APK build/install/device runtime — bajarilmadi (bu muhitda Gradle/Android SDK mavjud emas).
- AutoCAD/Optitex/Modaris kabi tashqi dasturda DXF round-trip — bajarilmadi.
- Custom LTYPE pattern definitions, lineweight, transparency va plot settings — qo‘llanmaydi.
