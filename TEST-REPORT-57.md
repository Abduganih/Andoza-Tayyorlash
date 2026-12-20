# TikuvCAD — Stage 57 measurement grading validation

- Gradatsiya qoidalarida ishlatilgan har bir o‘lchov bazaviy va har bir maqsad razmerda bo‘lishi shart. Yetishmasa, xabar qaysi razmer va qaysi o‘lchov haqida ekanini ko‘rsatadi (oldin umumiy «noto‘g‘ri» xabar edi).
- `validation.measurementKeys` ishlatilgan o‘lchovlar ro‘yxatini qaytaradi.
- `validation.warnings`: o‘lchov barcha o‘lchamlarda kattalashganda detal yuzasi kamayadigan holatlar (teskari gradatsiya) belgilanadi. Ogohlantirish bloklamaydi; natija ilovada ko‘rsatiladi.
- Ilova (`multiGradeRun`) ogohlantirishlarni natija blokida ko‘rsatadi, matn HTML-escape qilingan.
- Testlar: teskari gradatsiya ogohlantiradi, to‘g‘ri gradatsiya ogohlantirmaydi, etishmayotgan razmer o‘lchovi aniq xabar beradi, bazaviy o‘lcham yo‘q bo‘lsa ham aniq xabar beradi.
- `npm test`: PASS (33 tekshiruv). `npm run check`: PASS.

Cheklovlar: bu hali to‘liq o‘lchovga asoslangan gradatsiya kutubxonasi emas. Ogohlantirish faqat yuza monotonligini tekshiradi; chok, egri chiziq burchagi va ishlab chiqarish mosligi tekshirilmaydi. Gradatsiya koeffitsiyentlari hali ham konstruktor tomonidan kiritiladi. APK bu muhitda yig'ilmagan.
