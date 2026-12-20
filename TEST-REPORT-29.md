# TikuvCAD 29-bosqich sinov hisoboti

Sana: 2026-12-20

## O‘zgartirish
- DXF eksport funksiyasi `toDxf(items, { annotations })` parametrini qabul qiladi.
- Izohlar DXF R2000 `MTEXT` entity sifatida eksport qilinadi.
- Matn, X/Y joylashuvi (mm), balandlik, burilish va layer nomi yoziladi.
- Izoh qatlamlari LAYER jadvaliga avtomatik qo‘shiladi.
- MTEXT uzun matni 250 belgilik bo‘laklarga ajratiladi; import paytida qayta yig‘iladi.
- CAD workbench DXF eksportida loyihadagi annotation ma’lumotlarini ham uzatadi.
- Web assetlar Android APK ichidagi www papkaga sinxronlandi.

## Avtomatik tekshiruv
- `npm test`: PASS
- `npm run check`: PASS
- DXF MTEXT export/import round-trip: PASS
- Annotation layer preservation: PASS
- Long MTEXT chunk round-trip: PASS
- Invalid annotation rejection: PASS
- Android web assets synchronization: PASS

## APK holati
APK ushbu ish muhitida yig‘ilmadi: Android SDK mavjud emas va Gradle executable/wrapper mavjud emas. GitHub Actions workflow APK build qiladi, lekin workflow natijasi ushbu bosqichda olinmagan. Telefon sinovi bajarilmagan.

## Cheklovlar
- MTEXT barcha formatlash kodlari, font/style fayllari va annotative scale saqlanmaydi.
- Geometriyaning import qilingan ixtiyoriy DXF layer nomlari geometriya obyektlariga hali biriktirilmagan; bu bosqichda annotation layerlari saqlanadi.
- AAMA/ASTM PDS hali implementatsiya qilinmagan.
- Marker algoritmi sanoat darajasidagi global optimal nesting emas.
