# TikuvCAD 0.46.0 — 46-bosqich sinov hisoboti

## Yangi imkoniyat
- `gradePatternPiecesByMeasurements(pieces, baseMeasurements, sizeDefinitions)` API qo‘shildi.
- Bir nechta detalni bitta razmer to‘plamida birgalikda gradatsiya qiladi.
- Poligon va ulangan Bezier yo‘llarini qo‘llaydi.
- Har bir razmer uchun alohida geometriya nusxasi qaytaradi; bazaviy andoza o‘zgarmaydi.
- Kertiklar tayanch nuqta/segment siljishiga mos ko‘chiriladi.
- Chok haqi mavjud bo‘lsa, yangi razmer uchun chok geometriyasini qayta qurish zarurligi belgilanadi.
- Takroriy detal/razmer nomlari va yaroqsiz poligonlar rad etiladi.

## Tekshiruv
- `npm test`: PASS
- `npm run check`: PASS
- Android WebView geometriya fayli bilan baytma-bayt moslik: PASS
- ZIP yaxlitligi: tekshiriladi paketlash vaqtida

## Cheklovlar
- Gradatsiya qoidalarini konstruktor belgilashi kerak; avtomatik antropometrik qoidalar yaratilmaydi.
- Kertiklar faqat tayanch vertex/segment boshlanishining siljishi bilan ko‘chadi; egri bo‘ylab parametrli kertik gradatsiyasi keyingi bosqichga qoladi.
- Chok haqi qayta hisoblanmaydi, faqat qayta qurish kerakligi belgilanadi.
- CAD UI dagi razmer tanlash/qatlamlarni ko‘rsatish oqimiga hali ulanmagan.
- APK yig‘ilmadi va jismoniy qurilmada sinovdan o‘tmadi.
