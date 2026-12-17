# TikuvCAD — Professional CAD yo‘l xaritasi

## Hozirgi holat (2026-12-17, feature branch auditi)
- Android WebView ilovasi va alohida santimetr birlikli CAD geometriya yadrosi mavjud.
- CAD canvas: nuqta, chiziq, Bézier, tanlash, ko‘chirish, o‘lchash, snap, undo/redo va asosiy SVG kontur nuqtalarini tahrirlash mavjud.
- Geometriya yadrosi: chiziq kesishishi, adaptiv Bézier tekislash, uzunlik, ochiq polyline offset, yopiq polygon offset, o‘zaro kesishuv tekshiruvi va transform mavjud.
- 2026-12-17 da mm qiymatidan chok haqi hisoblaydigan `seamAllowance` API va qirraga bog‘langan `notchGeometry` API qo‘shildi. Ular geometriya/test qatlamida; hali asosiy andoza canvasidagi to‘liq interaktiv chok haqi/kertik vositasi sifatida ulanmagan.
- Marker engine, gradatsiya engine va DXF eksport modullari mavjud; ularning mavjudligi ishlab chiqarish aniqligi yoki Optitex bilan tenglikni o‘z-o‘zidan isbotlamaydi.
- GitHub Actions geometriya, CAD editor, pattern, gradatsiya, DXF, marker testlari va imzolangan APK yig‘ilishini tekshiradi.
- Konstruksiya formulalari real etalon andozalar va tikuv namunalarida tekshirilishi kerak; DXF import, PDF/plotterdagi 1:1 kalibrlash va to‘liq marker sifat nazorati alohida tekshiruv talab qiladi.


## Tashqi andoza fayllari importi — 2026-12-18
- TikuvCAD interfeysiga telefon xotirasidan SVG, DXF, PDF, AI va JSON tanlash maydoni qo‘shildi; Android WebView uchun ACTION_OPEN_DOCUMENT fayl tanlagichi qo‘shildi.
- SVG: guruhlangan TikuvCAD ishlab chiqarish SVG metadata bilan import qilinadi; oddiy SVG yopiq path konturlari transformlar bilan DXF geometriyaga aylantirilib, marker hujjatiga import qilinadi.
- DXF: yopiq LWPOLYLINE va klassik R12 POLYLINE/VERTEX konturlari import qilinadi; INSUNITS avtomatik aniqlanadi, mm/cm/inch o‘giriladi, Y o‘qi CAD dan ekran koordinatasiga moslanadi. Ochiq konturlar va bulge yoylar hozircha rad etiladi yoki ogohlantiriladi.
- PDF: Android tashqi PDF ko‘ruvchisida ochiladi; PDF vektorini ichki tahrirlanadigan andozaga aylantirish hozircha yo‘q.
- AI: PDF-compatible Illustrator fayllari tashqi PDF ko‘ruvchida ochiladi; PostScript-only AI fayllari Illustrator’dan SVG/PDF qilib qayta saqlanishi kerak.
- Import qilingan noma’lum SVG/DXF dan chok haqi, kertik, tanda ipi yoki buklama taxmin qilinmaydi; productionReady false qoladi.

## BLUE DRESS ishlab chiqarish nazorati — 2026-12-18
- Har bir 42–54 razmer uchun konstruksiya geometriyasi alohida qayta hisoblanadi; asosiy nazorat nuqtalari va yeng/qo‘ltiq/yon chok uzunliklari diagnostikada beriladi.
- Yeng boshi egri chizig‘i old+orqa qo‘ltiq o‘mizi yig‘indisiga 1 sm erkinlik bilan moslashtiriladi; hisobiy tolerans ±1.5 mm.
- Old va orqa yon choklar bir xil yon bel nuqtasiga ulanadi va farq 0.5 mm toleransda tekshiriladi.
- BLUE DRESS uchun alohida ishlab chiqarish SVG yaratiladi: 10 mm chok haqi kesim konturi, tikuv chizig‘i, kertik va tanda ipi qatlamlari.
- DXF R12 eksporti ishlab chiqarish SVG dan olinadi; CUT, SEAM, NOTCH va GRAIN qatlamlari saqlanadi.
- PDF chop etish A4 plitkalarga bo‘linadi va 100 mm kalibrlash chizig‘i/kvadrati bilan 1:1 masshtabni tekshirishga imkon beradi.
- Marker importi chok haqi, kertik, tanda ipi, detal miqdori va buklama chizig‘ining aniq segmentini saqlaydi. **Buklama chizig‘ini mato chetiga bog‘lab joylashtirish marker algoritmida hali yo‘q; buklamali detallar bo‘lsa marker hisoblash xavfsizlik uchun rad etiladi.** Buni ishlab chiqarishga tayyor marker deb hisoblamang.
- BLUE DRESS uchun front peplum markaz qirrasi egri bo‘lgani sababli buklamada kesilmaydi; old baska 2 dona, orqa baska 2 dona kesiladi. Faqat to‘g‘ri markaz old lif buklamada kesiladi.
- 2026-12-18: BLUE DRESS regression, marker import, CAD, grading va DXF qatlam testlari muvaffaqiyatli yakunlandi; imzolangan APK GitHub Actions artifact sifatida yig‘ildi. Bu avtomatik geometriya va build tasdig‘i, mato/namuna sinovi o‘rnini bosmaydi.
- Modelning o‘lchovlari hozircha taxminiy 48 baza qiymatlaridan keladi; haqiqiy tana o‘lchovi, maket va tikilgan namuna tekshiruvisiz productionReady false qoladi.

## Maqsad
Optitex'dan ilhomlangan, ammo mustaqil TikuvCAD: aniq 2D konstruksiya, parametrik andoza, tahrirlash, gradatsiya, marker va ishlab chiqarishga tayyor eksport. Optitex'ning yopiq kodi yoki interfeysi ko‘chirilmaydi.

## Bosqichlar
1. **Geometriya yadrosi** — santimetr koordinatalari, nuqtalar, chiziq kesishishi, Bézier egri chiziqlari, uzunlik, offset, transform va chegaralar. Chok haqi mm qiymatidan sm geometriyaga o‘tkaziladi; kertik koordinatasi qirra uzunligi bo‘yicha hisoblanadi. Har bir funksiya avtomatik test qilinadi.
2. **CAD canvas va obyekt modeli** — alohida detal/qatlamlar, nuqta va egri chiziqni tanlash, ko‘chirish, o‘lchash, snap, undo/redo.
3. **Konstruksiya modullari** — libos old/orqa, yeng, yoqa, shim, yubka; formulalar va nazorat o‘lchovlari. Har modul real tekshirilgan etalon andoza bilan solishtiriladi.
4. **Ishlab chiqarish atributlari** — chok haqi, tanda ipi, kertik, buklama, detal nomi va chok uzunligi nazorati. Geometriya API qo‘shildi; keyingi vazifa canvas va PatternDocument bilan bog‘lash.
5. **Gradatsiya** — o‘lchamlar jadvali, X/Y gradatsiya qoidalari, 42–54 seriya, ustma-ust ko‘rish va o‘lchamlararo farq.
6. **Marker va material** — mato eni, detallarni aylantirish/joylashtirish, sarf va chiqindi foizi.
7. **Eksport va chop etish** — DXF/SVG/PDF, A4 plitka va plotter 1:1; kalibrlash kvadrati bilan masshtab tekshiruvi.

## Sifat mezonlari
- Geometriyada NaN/Infinity bo‘lmasligi va o‘lcham birliklari aniq bo‘lishi.
- Yopiq kontur, chok uzunligi va detal juftligi tekshiruvlari.
- Har bir konstruksiya uchun o‘lchamli etalon namuna bilan regressiya testlari.
- PDF/plotterda 10 sm nazorat chizig‘i aynan 10 sm chiqishi.
- Eski ishlaydigan funksiyalar yangi CAD moduliga bosqichma-bosqich ko‘chiriladi; asosiy branch to‘g‘ridan-to‘g‘ri o‘zgartirilmaydi.

## Hozirgi branch
`feature/optitex-style-cad-foundation` — alohida ish tarmog‘i. `main` branch bevosita o‘zgartirilmaydi.

## Keyingi aniq qadamlar
1. CAD canvasda yopiq asosiy detalni tanlab, chok haqini alohida CUT/SEAM qatlamlari bilan ko‘rsatish.
2. Kertiklarni qirra bo‘ylab masofa bilan qo‘yish, ko‘chirish va DXF NOTCH qatlamiga chiqarish.
3. Chok uzunligi juftligini, ochiq/yopiq kontur, o‘zaro kesishish va detal nomi bo‘yicha ishlab chiqarish tekshiruvlarini qo‘shish.
4. 42–54 gradatsiya uchun X/Y qoidalarini etalon andozalar bilan tekshirish.
5. Marker joylashtirishda chok haqi, tanda ipi, buklama va aylantirish cheklovlarini vizual va sonli tekshirish.
6. PDF/A4 va plotter 1:1 chiqishini fizik 100 mm nazorat chizig‘i bilan sinash.
