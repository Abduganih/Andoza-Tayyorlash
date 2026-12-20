# TikuvCAD 0.32.0 — 32-bosqich sinov hisoboti

## Yangi imkoniyatlar
- Qatlam nomini o'zgartirish: andoza geometriyasi, izohlar va yashirish holati yangi nomga ko'chadi.
- Faqat bo'sh qatlamni o'chirish; ichida obyekt bo'lgan qatlam o'chirilmaydi.
- Qatlamni qulflash/qulfdan chiqarish. Qulflangan qatlamdagi detalni sudrash, koordinatasini o'zgartirish, burish, akslantirish, offset qilish yoki o'chirish bloklanadi. Umumiy tozalash ham qulflangan detallar bo'lsa to'xtaydi.
- ACI rangini UI orqali tanlash.
- CONTINUOUS, DASHED, DOTTED, DASHDOT chiziq turlarini UI va SVG previewda ko'rsatish.
- DXF eksportida to'rtta standart LTYPE ta'rifi yoziladi; noma'lum custom linetype xavfsiz ravishda CONTINUOUS ga tushiriladi.
- Layer lock va sozlamalar JSON loyiha saqlashida layer metadata bilan birga qoladi.
- Android ichidagi web assetlar asosiy JS bilan sinxronlashtirildi.

## Tekshiruvlar
- `npm test` — PASS.
- `npm run check` — PASS.
- DXF LTYPE ta'riflari va layerga biriktirish regression testlari — PASS.
- Qatlam rename/delete/lock/color/linetype bo'yicha source regression assertionlari — PASS.
- Android asset synchronization — PASS.

## Bajarilmagan sinovlar
- Gradle/Android SDK mavjud emas; APK build/install bajarilmadi.
- Telefonda qatlam panelining real touch/UI sinovi bajarilmadi.
- DXF DASHED/DOTTED/DASHDOT ko'rinishi AutoCAD/Optitex/Modaris ichida tekshirilmadi.

## Cheklovlar
- Layer lock — TikuvCAD loyihasining ichki xususiyati; standart DXF LAYER jadvali bu lock holatini boshqa CAD dasturiga ko'chirmaydi.
- DXF eksportida standart linetype ta'riflari bor, lekin arbitrary custom linetype pattern, lineweight va transparency to'liq qo'llanmaydi.
- Bu bosqich Optitex tengligini bildirmaydi.
