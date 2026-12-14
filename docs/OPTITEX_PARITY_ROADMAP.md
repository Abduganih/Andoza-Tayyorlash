# TikuvCAD — Professional CAD yo‘l xaritasi

## Hozirgi holat (main branch auditi)
- Android WebView ilovasi; UI va andoza dvigateli HTML/CSS/JavaScript ichida.
- `patterns.js` tayyor SVG konturlarini o‘lchovlardan taxminiy formula bilan chizadi.
- `app.js` asosan o‘lchov formasi, chizma ko‘rish, SVG saqlash va Android print ko‘prigini boshqaradi.
- Hozirgi testlar SVG mavjudligi, ayrim dart va yoqa uzunligi tekshiruvlarini bajaradi; ular real kiyim mosligini yoki ishlab chiqarish aniqligini isbotlamaydi.
- Hozircha interaktiv CAD obyekt modeli, tanlash/tahrirlash, parametrik bog‘lanishlar, to‘liq gradatsiya, marker nesting va DXF import/export mavjud emas.

## Maqsad
Optitex'dan ilhomlangan, ammo mustaqil TikuvCAD: aniq 2D konstruksiya, parametrik andoza, tahrirlash, gradatsiya, marker va ishlab chiqarishga tayyor eksport. Optitex'ning yopiq kodi yoki interfeysi ko‘chirilmaydi.

## Bosqichlar
1. **Geometriya yadrosi** — santimetr koordinatalari, nuqtalar, chiziq kesishishi, Bézier egri chiziqlari, uzunlik, offset, transform va chegaralar. Har bir funksiya avtomatik test qilinadi.
2. **CAD canvas va obyekt modeli** — alohida detal/qatlamlar, nuqta va egri chiziqni tanlash, ko‘chirish, o‘lchash, snap, undo/redo.
3. **Konstruksiya modullari** — libos old/orqa, yeng, yoqa, shim, yubka; formulalar va nazorat o‘lchovlari. Har modul real tekshirilgan etalon andoza bilan solishtiriladi.
4. **Ishlab chiqarish atributlari** — chok haqi, tanda ipi, kertik, buklama, detal nomi va chok uzunligi nazorati.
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
`feature/optitex-style-cad-foundation` — yangi geometriya yadrosi uchun alohida ish tarmog‘i.
