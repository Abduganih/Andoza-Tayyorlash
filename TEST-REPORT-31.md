# TikuvCAD 0.31.0 — 31-bosqich sinov hisoboti

## O‘zgargan qismlar
- `assets/cad-workbench.js`: qatlamlar bo‘yicha guruhlash, yangi qatlam yaratish, qatlamni ko‘rsatish/yashirish, tanlangan detalni qatlamga o‘tkazish, qatlam rangini CAD chizmasida qo‘llash, ko‘rinish holatini JSON/localStorage saqlash va tiklash.
- `app/src/main/assets/www/cad-workbench.js`: sinovdan o‘tgan JS bilan sinxron.
- `app/src/main/assets/www/style.css`: yangi qatlam boshqaruv elementlari uslublari.
- `app/build.gradle.kts`: versionCode 31, versionName 0.31.0.
- `.github/workflows/build-apk.yml`: APK artifact nomi 0.31.0.
- `tests/regression.test.js`: qatlam boshqaruvi va Android asset sync tekshiruvlari.

## Natijalar
- `npm test` — PASS.
- `npm run check` — PASS.
- Qatlam yaratish — PASS (kod darajasidagi regression assertion).
- Tanlangan detalni qatlamga biriktirish — PASS (kod darajasidagi regression assertion).
- Qatlam visibility state va SVG render gating — PASS (kod darajasidagi regression assertion).
- JSON/localStorage persistence wiring — PASS (kod darajasidagi regression assertion).
- DXF layer metadata round-trip oldingi testlari — PASS.
- Android packaged JS asset synchronization — PASS.

## Bajarilmagan sinovlar
- Android APK build/install/device runtime — bajarilmadi (ish muhitida Gradle/Android SDK yo‘q).
- Haqiqiy telefonda qatlam panelini bosib ko‘rish — bajarilmadi.
- DXFni Optitex/Modaris/AutoCAD ichida round-trip — bajarilmadi.

## Cheklovlar
- Qatlam rename/delete, lock/freeze, rangni UI orqali o‘zgartirish va custom linetype pattern rendering hali yo‘q.
- Bu bosqich Optitex tengligini anglatmaydi.
