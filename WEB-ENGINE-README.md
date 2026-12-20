# TikuvCAD-21 — APK ichidan ajratilgan manba va tekshiruv

Bu paket foydalanuvchi yuborgan `TikuvCAD-21.apk` ichidagi HTML/CSS/JavaScript aktivlaridan tuzildi.
Bu Android Studio/Gradle loyihasi emas va qayta imzolangan APK emas.

## Kiritilgan tuzatishlar
1. `assets/nesting-engine.js`: marker maydoni har bir detal uchun alohida musbat qiymat sifatida yig‘iladi.
2. Marker joylashtirish qidiruvi kengaytirildi: 0°, 90°, 180°, 270° yo‘nalishlar, tanda bo‘yicha aylantirishni cheklash, bottom-left nomzod koordinatalari va zarur bo‘lsa panjara fallback ishlatiladi.
3. Qidiruv natijasida tekshirilgan nomzodlar soni `candidateChecks` maydonida qaytariladi.
4. `tests/regression.test.js`: teskari yo‘nalishli konturlar, 90° aylantirish, tanda yo‘nalishi qat’iy bo‘lgan detal va mavjud arifmetik tekshiruvlar qo‘shildi.

## Tekshiruv
- JavaScript sintaksis tekshiruvi: `npm run check`
- Regression testlar: `npm test`

## Muhim cheklovlar
- Marker algoritmi hozircha sanoat darajasidagi global optimal nesting emas. U bottom-left nomzod qidiruvi va panjara fallback bilan taxminiy joylashtirishni bajaradi; murakkab konkav konturlar, mato naqshi repeat'i, bir yo‘nalishli tuk, juft detallar va qatlamli bichish bo‘yicha to‘liq sanoat validatsiyasi hali yo‘q.
- Tikilgan namunalar bilan moslik, haqiqiy mato yo‘nalishi, cho‘ziluvchanlik,
  naqsh takrorlanishi va kesish texnologiyasi alohida validatsiya talab qiladi.
- Gradatsiya moduli nuqtalar siljishini hisoblaydi; bu o‘z-o‘zidan barcha kiyim
  turlari uchun tayyor konstruktorlik gradatsiya qoidalari degani emas.
- APKni qayta yig‘ish va imzolash uchun original Android wrapper/Gradle loyihasi,
  signing sozlamalari va build muhiti kerak. Bu paketdan to‘g‘ridan-to‘g‘ri APK
  deb foydalanmang.

## Keyingi professional bosqichlar
1. Pattern piece ma'lumot modelini (kontur, ichki chiziqlar, tanda, kertik, chok haqi) yagona qilish.
2. Bezier konturlari uchun barqaror offset va o‘zaro kesishuvni qayta ishlash.
3. Chok juftlarini kontur bo‘ylab segment/egri uzunlik bilan solishtirish.
4. Gradatsiya qoidalarini kiyim turi va detal kesimiga bog‘lash.
5. Markerga aylantirishda tanda, aylantirish siyosati, mato eni va detal miqdorini qat'iy tekshirish.
6. A4/A0 PDF masshtab kalibrovkasi va DXF import/export round-trip testlari.
7. Har bir release oldidan avtomatik test va qurilmada APK smoke-test.

## 3-bosqich: o‘lchovga asoslangan gradatsiya
- Ishlab chiqarish bo‘limiga yangi o‘lchovga asoslangan gradatsiya paneli qo‘shildi.
- Har bir andoza nuqtasi uchun X/Y yo‘nalishida tana o‘lchoviga bog‘liq koeffitsiyentlar beriladi.
- Bazaviy va maqsadli o‘lchovlar farqi geometriya yadrosining `gradeByMeasurementDeltas` funksiyasi orqali nuqtalarga qo‘llanadi.
- Hisoblangan nuqtalar koordinatalari mm da chiqariladi.
- Regression testlar to‘g‘ri o‘lchov delta va yetishmayotgan o‘lchov kalitini tekshiradi.

Bu vosita umumiy hisoblash mexanizmi; koeffitsiyentlar tayyor universal razmer jadvali emas. Har bir kiyim turi, detal va bazaviy razmer uchun konstruktor tasdiqlagan qoidalar kerak.


## 4-bosqich — chok uzunligi QA

CAD chok tekshiruvi endi oddiy chiziq/polyline va native Bezier path uchun bir xil API orqali ishlaydi. Natijada umumiy chok uzunligi, segmentlar soni va ruxsat etilgan farq ko‘rsatiladi. Bu uzunlik mosligini tekshiradi; chok egri shakllarining fazoviy mos tushishini, tikishdagi ease taqsimotini yoki yeng boshi/qo‘ltiq o‘mizi konstruktorlik me’yorlarini avtomatik tasdiqlamaydi.


## 5-bosqich — kertiklar oralig‘i nazorati

CAD yon paneliga tanlangan yopiq detalga tegishli kertiklar uchun minimal masofa tekshiruvi qo‘shildi. Tekshiruv kertiklar sonini va belgilangan chegaradan yaqin juftlarni ko‘rsatadi. Bu geometrik masofa auditi; konstruktiv kertik joylari va tikuv texnologiyasi andazachi tomonidan tasdiqlanishi kerak.


## 6-bosqich — marker burilish aniqligi

Marker qidiruvida erkin buriladigan detallar uchun 90°, 45°, 30° yoki 15° burilish qadami tanlanadi. Tanda yo‘nalishi `grainline: fixed` bo‘lgan detallar aylantirilmaydi. Natijada sinab ko‘rilgan burchaklar va geometrik nomzod tekshiruvlari soni ko‘rsatiladi. Mayda burchak qadami qidiruvni sekinlashtirishi mumkin. Algoritm hali evristik; global optimal joylashuv va sanoat CAD marker sifati kafolatlanmaydi.


## 7-bosqich — marker uch-nuqta moslashtirish qidiruvi

Marker qidiruvi avval faqat mato cheti va joylangan detallar bounding-box burchaklaridan nomzodlar hosil qilardi. Endi har bir burilish varianti uchun joylangan konturlarning uch nuqtalari va gap-offset koordinatalari ham nomzod sifatida tekshiriladi. Nomzodlar pastdan-yuqoriga, chapdan-o‘ngga saralanadi; kontur kesishishi va minimal masofa shartlari saqlanadi. `vertexCandidateCount` yangi qidiruv tekshiruvlarini hisoblaydi.

Cheklov: bu hali industrial nesting emas. Egri konturlar poligon nuqtalariga oldindan tekislangan bo‘lishi, kesishmaslik va masofa hisoblari poligon aniqligiga bog‘liq. Mato naqshi, juft detallarni qat’iy simmetrik joylashtirish, interaktiv qo‘lda tahrir va global optimal yechim bu bosqichda yo‘q.


## 8-bosqich — interaktiv marker tahriri

Marker natijasi endi SVG maydonida ko‘rsatiladi. Foydalanuvchi detallarni barmoq/sichqoncha bilan surishi mumkin; har bir siljitish mato chegarasi, kontur kesishishi va minimal oraliq bo‘yicha tekshiriladi. Noto‘g‘ri joyga ko‘chirish rad etiladi. Avtomatik joylashuvni tiklash tugmasi bor. Bu qo‘lda joylashuv tahriri; hali marker faylini DXF/PDF marker eksporti yoki global optimal nesting deb hisoblamang.

Tekshiruv: `npm test` va `npm run check` muvaffaqiyatli. Brauzer/Android WebView’da sensorli qurilma sinovi alohida talab qilinadi.

## 9-bosqich — marker detalini qo‘lda burish

Marker muharririda detalni tanlab, burchak kiritib burish mumkin. Burishdan so‘ng kontur mato enidan tashqariga chiqmasligi, boshqa detallar bilan kesishmasligi va belgilangan minimal oraliqni saqlashi tekshiriladi. Burish geometriyasi detal markazi atrofida bajariladi; natija kontur koordinatalarida saqlanadi. Bu interaktiv tahrir funksiyasi, sanoat marker optimizatori yoki Optitex bilan tenglik da’vosi emas.

Tekshiruv: `npm test` va `npm run check`.


## 10-bosqich — marker SVG eksporti

Marker natijasini to‘liq mato eni va hisoblangan uzunligi bo‘yicha SVG vektor faylga chiqarish qo‘shildi. Konturlar millimetr birlikda va 1:1 viewBox bilan yoziladi; detal nomi va burilish burchagi ham ko‘rsatiladi. SVG vektor eksporti PDF emas; chop etishda printer masshtabini 100% / actual size qilib tekshirish zarur. SVG eksporti hozir marker konturlarini chiqaradi, kesim chok haqi yoki avtomatik plotter tilini generatsiya qilmaydi.

## 11-bosqich — marker DXF eksporti

Marker hisoblangan joylashuvini DXF R2000 (AC1015) formatida eksport qilish qo‘shildi. Faylda `$INSUNITS=4` (millimetr), mato chegarasi `MATO`, detallar yopiq `LWPOLYLINE` konturlari `KONTUR`, nom/burilish yozuvlari `YORLIQ` qatlamida saqlanadi. Bu marker DXF eksportidir; AAMA/ASTM PDS almashuv formati emas. Uni ishlab chiqarishga yuborishdan oldin CAD dasturida ochib, 100 mm kalibrovka chizig‘i bilan masshtabni tekshirish kerak.


## 12-bosqich — markerga tanda chizig‘i va kertiklarni uzatish

CAD yopiq detali bilan bog‘langan tanda chizig‘i (o‘rta nuqtasi kontur ichida bo‘lsa) hamda `parentPieceId` orqali shu detalga biriktirilgan kertiklar marker ma’lumotiga olinadi. Detal joylashtirilganda ushbu belgilar kontur bilan birga koordinata va burilish transformatsiyasidan o‘tadi. DXF eksportida tanda `TANDA` qatlamida, kertiklar esa `KERTIK` qatlamida `LINE` obyektlari sifatida yoziladi. Tanda chizig‘i bor detal avtomatik burilmaydi.

Cheklov: tanda chizig‘ini detalga biriktirish hozircha uning o‘rta nuqtasi kontur ichida ekaniga asoslanadi; bir-biriga yaqin yoki ustma-ust detallar uchun foydalanuvchi tekshiruvi kerak. Kertiklar faqat CAD modelida `parentPieceId` bilan bog‘langan bo‘lsa eksport qilinadi. Bu DXF qatlamli eksporti; AAMA/ASTM PDS emas va Optitex bilan to‘liq moslik tasdiqlanmagan.


## 13-bosqich — chok haqi burchaklari

Yopiq kontur chok haqi uchun miter, bevel va round birikma usullari qo‘shildi. Miter keskin burchakni limit bilan cheklaydi; bevel burchak uchini qiya kesadi; round burchakni yoy bo‘ylab segmentlaydi. Natija o‘zini kesish va yaroqsiz poligon tekshiruvlaridan o‘tadi. Bu geometriya yadrosi imkoniyati bo‘lib, sanoat andozalarida ichki burchaklar, juda tor joylar va turli mato texnologiyasi bo‘yicha konstruktor tasdig‘i talab qilinadi.

## 14-bosqich — tutash Bezier kontur gradatsiyasi

`TikuvCADGeometry.gradeConnectedBezierPathByMeasurements(path, vertexRules, controlRules, baseMeasurements, targetMeasurements)` funksiyasi ko‘p segmentli ochiq/yopiq Bezier andozani o‘lchov farqlari asosida gradatsiya qiladi. Segmentlar orasidagi umumiy uchlar bitta `v0`, `v1` ... qoida bilan boshqariladi; shu sababli qo‘shni segmentlarning tutashuvi saqlanadi. Kubik Bezier nazorat nuqtalari standart holatda mos uch nuqtaning siljishini meros oladi; kerak bo‘lsa `controlRules` ichida `s0_p1`, `s0_p2` kabi alohida qoidalar beriladi.

Bu geometrik gradatsiya mexanizmi. Har bir kiyim modeli uchun `vertexRules` va `controlRules` konstruktor tomonidan ishlab chiqilishi va bazaviy/yangi razmer o‘lchovlari bilan tekshirilishi shart. Qoidalar avtomatik ravishda Optitex model qoidalarini tiklamaydi va ishlab chiqarish tasdig‘ini almashtirmaydi.


## 15-bosqich — razmerlar bo‘yicha chok mosligini tekshirish

- `gradeAndCheckSeams()` har bir kiritilgan razmer uchun juft Bezier choklarni alohida gradatsiya qiladi.
- Har juft chok uzunligi mm da hisoblanadi; farq foydalanuvchi belgilagan ruxsat bilan solishtiriladi.
- Ishlab chiqarish panelida chok juftlari, bazaviy o‘lchovlar va razmerlar JSON orqali kiritiladi.
- Natija mos/mos emas holatida jadval ko‘rinishida beriladi.
- Bu avtomatik geometrik nazorat; chokning kiyimda o‘tirishi, konstruksiya va texnologik talablar andazachi tomonidan tasdiqlanishi kerak.

## 16-bosqich — yeng/qo‘ltiq o‘mizi razmerlar nazorati

- `TC.debug.auditSleeveFitSeries(series, tolerance)` har bir kiritilgan razmer uchun o‘lchovlarni mustaqil tekshiradi, old/orqa qo‘ltiq o‘mizi va yeng boshi Bezier uzunliklarini hisoblaydi, yig‘im hamda uzunlik farqlarini qaytaradi.
- Ishlab chiqarish oynasiga razmerlar JSON maydoni va nazorat tugmasi qo‘shildi.
- Razmer o‘lchovlari foydalanuvchi/andazachi tomonidan kiritiladi; ilova tayyor standart razmer jadvalini o‘zi to‘qib chiqarmaydi.
- Bu matematik moslik tekshiruvi, kiyimning gavdaga o‘tirishini yoki sanoat konstruksiyasini tasdiqlamaydi. Maket va real bichish sinovi zarur.
- Regression testlar bir nechta razmer, noto‘g‘ri o‘lchov, takroriy razmer nomi va tolerance holatlarini tekshiradi.


## 17-bosqich — yeng boshi kertiklarini yoy uzunligi bo‘yicha joylashtirish

- Yeng andozasida old yeng boshi uchun bitta, orqa yeng boshi uchun ikkita nazorat kertigi chiziladi.
- Kertiklar Bezier parametrining taxminiy yarmida emas, egri chiziq yoy uzunligining 50% nuqtasida joylashtiriladi.
- Razmer nazorati natijasida kertiklarning old/orqa egri chiziq bo‘ylab masofasi ham qaytariladi.
- Bu tikuv qismlarini belgilashga yordam beradi; gavdaga o‘tirish, ease taqsimoti va sanoat konstruktorlik standartlari alohida tekshiruv talab qiladi.

## 18-bosqich — yeng tirsak chizig‘i va ixtiyoriy vitochka belgisi

- Yeng andozasiga tirsak nazorat chizig‘i qo‘shildi; u yeng uzunligining taxminan 56% nuqtasida chiziladi.
- `YengTirsakVitochka` nomli yangi o‘lchov maydoni qo‘shildi. Qiymat 0 bo‘lsa vitochka o‘chiq; andazachi musbat qiymat kiritsa chizmada shu miqdorli vitochka belgisi ko‘rsatiladi.
- Kiritilgan qiymat manfiy yoki 300 sm dan katta bo‘lsa o‘lchov validatsiyasi rad etadi.
- Regression testlar tirsak chizig‘i, o‘chiq holat, vitochka belgisi va noto‘g‘ri qiymatlarni tekshiradi.

Cheklov: bu bosqich tirsak chizig‘i va vitochka joylashuv belgisini qo‘shadi; vitochkani yopish orqali yeng konturini qayta shakllantirish, ikki chokli yengning yuqori/pastki detallari va gradatsiya qoidalari hali bajarilmagan. Joylashuv hozircha umumiy geometrik qoida, modelga mos konstruktor formulasi emas. Maketda tekshirish zarur.

## 22-bosqich — DXF R2000 import

CAD oynasidagi ochish maydoni endi `.dxf` ham qabul qiladi. `TikuvCADGeometry.fromDxf()` DXF group-code juftlarini tekshiradi, `$INSUNITS` orqali mm/cm/m/inch/feet koordinatalarini millimetrga aylantiradi va quyidagi obyektlarni o‘qiydi: LINE, POINT, LWPOLYLINE, POLYLINE/VERTEX va SPLINE. To‘rt nazorat nuqtali cubic clamped SPLINE Bezier egri chizig‘i sifatida saqlanadi; boshqa qo‘llab-quvvatlanadigan spline poliliniyaga yaqinlashtiriladi. Import geometriyani tekshiradi va muvaffaqiyatsiz importda joriy CAD chizmasini almashtirmaydi.

Cheklovlar: bulge yoylari, ARC/CIRCLE, INSERT/BLOCK, HATCH, DIMENSION, 3D/mesh poliliniyalar, ayrim murakkab NURBS/spline holatlari hamda AAMA/ASTM PDS semantikasi hali qo‘llanmaydi. Matn va noma’lum entitylar e’tiborsiz qoldiriladi. DXF importi universal CAD mosligi degani emas; ishlab chiqarishdan oldin boshqa CADda kalibrovka va kontur tekshiruvi zarur.

### 25-bosqich DXF import cheklovlari
`BLOCK` va `INSERT` uchun bir pog‘onali, tekislikdagi, bir xil musbat X/Y masshtabli joylashtirish qo‘llanadi. Ichma-ich bloklar, MINSERT, non-uniform/negative scale qo‘llanmaydi. Ellips va spline egri geometriyalari import jarayonida poliliniyaga yaqinlashtirilishi mumkin.


## 27-bosqich — ichma-ich BLOCK/INSERT
DXF importer BLOCK ichidagi INSERT havolalarini rekursiv ochadi. Transformlar lokal blok koordinatasidan tashqi joylashuvga ketma-ket qo‘llanadi; MINSERT massivlari ham ichki bloklarda ishlaydi. Rekursiya 8 daraja va 10 000 geometriya bilan cheklangan. Non-uniform/negative scale va XREF/ATTRIB hali qo‘llanmaydi. Regression test: nested CHILD→PARENT, tashqi uniform scale va 90° rotation.


## Stage 28 — DXF annotations
`TikuvCADGeometry.fromDxf()` now returns `annotations` and `layers` alongside geometry. TEXT/MTEXT/ATTRIB/ATTDEF are preserved as read-only drawing labels; labels within BLOCK/INSERT receive the instance transforms. The Android CAD workbench renders imported labels and includes them in TikuvCAD JSON project save/export.

## Stage 35 — per-edge seam allowance geometry (0.35.0)
`offsetPolygonByEdges` builds an outward cutting contour using one allowance value per original edge. The CAD detail panel can apply uniform or per-edge allowances and binds the generated contour to the garment-piece model. Marker extraction selects the generated cutting contour without duplicating the piece. Undo/redo includes piece metadata. Curves are flattened at 0.05 mm and offset as polygons; exact analytic curve offsets and industrial corner handling are not yet implemented.

## Stage 36 — notch transfer
When a garment piece has a generated seam-allowance contour, marker extraction maps each linked notch from the original seamline to the corresponding edge of the cutting contour. The source edge and its fractional position are retained, and the output notch angle follows the cutting-edge tangent. This relies on matching contour vertex order and is not a generalized curve-matching solution.


## Stage 37 — vitochkani geometriya asosida yopish

- Added `createDartGeometry(apex, leg1, leg2)` to validate dart legs and calculate intake, angle, fold bisector and deterministic closure rotation.
- Added `closeDartPoint` and `closeDartPoints` to rotate selected geometry points around the dart apex so the second leg aligns with the first.
- Preserved the original point set; closure returns a new point array.
- Mirrored geometry core into Android WebView assets.
- Release: 0.37.0 / versionCode 37.
- This is a geometric primitive, not yet an automatic full-pattern dart manipulation UI. Complex seam topology and curve rejoining still require integration and validation.


## Stage 38 — contour-aware dart closure geometry

- Added `closeDartOnContour(points, apexIndex, leg1Index, leg2Index, movingIndices)` to apply the stage-37 dart rotation to a selected contour vertex set.
- Returns transformed points, an untouched copy of original points, dart intake/angle/rotation metadata, moved indices, and polygon validity diagnostics.
- Rejects invalid indices, duplicate moving indices, degenerate dart legs, and a moving set that omits the second dart leg.
- Android WebView geometry asset is synchronized with the source asset.
- Limitation: this is a geometry API, not yet a complete interactive dart tool in the CAD canvas; dart seam shaping and curve-handle continuity remain future work.


## Stage 39 — interactive dart close / reopen

- Added a CAD panel for dart closure on a selected closed polygon.
- Apex is entered as real X/Y coordinates (mm), while the two dart legs are selected by contour vertex index.
- A JSON index list defines the second dart leg and the contour vertices that rotate with it.
- Closing stores the original contour and dart metadata on the geometry item; reopening restores the exact original vertices.
- Both actions honor locked CAD layers and participate in undo/redo snapshots.
- Geometry engine now includes `closeDartByApex`, which models an interior dart apex and boundary legs.
- Android WebView assets mirror the updated source.
- Limitation: this first UI iteration uses numeric vertex indices rather than tapping the actual vertices on the canvas. It supports polygon contours; Bezier curve handle continuity and automatic dart-leg picking are not implemented yet.


## Stage 40 — canvas-based dart point picking

- Added direct CAD-canvas selection for dart apex, first leg, second leg, and rotating contour vertices.
- Apex is selected by clicking inside the selected polygon; leg and contour vertices are selected by nearest-vertex hit testing.
- Selected contour vertices are highlighted while picking; moving vertices can be toggled on/off and the second leg is retained automatically.
- Numeric X/Y and index fields remain available as a fallback.
- The existing close/reopen actions now consume picked values, retain the original polygon for exact reopening, and preserve undo/redo behavior.
- Android WebView assets synchronized.
- Limitations: polygon contours only; vertex selection is nearest-vertex snapping, not topological curve splitting; Bezier handles, automatic dart seam shaping and grading propagation are not implemented.

## Stage 41 — curve hit-testing foundation
`closestPointOnCubic(point,p0,p1,p2,p3)` and `closestPointOnBezierPath(point,segments)` return a closest point and segment parameter `t`. Cubic queries use sampling plus bounded Newton refinement; line segments use exact projection. These APIs are intended for later curve-aware editing and dart placement. They do not yet perform Bezier dart closure or segment splitting.

### Stage 42 Bezier geometry
`splitCubicBezier(p0,p1,p2,p3,t)` returns exact left/right cubic control sets and their shared split point. `splitBezierSegment(segment,t)` supports `L` and `C`. `rotateBezierSegment(segment,apex,angle)` rotates every defined control point without mutating the input. These are primitives; complete path-level dart closure is not yet integrated.

### Stage 43 Bezier dart closure
Use `closeDartOnBezierPath` with a closed `bezierPath` segment array and two `{segmentIndex, t}` hit descriptors. The operation is immutable and returns `segments`, `originalSegments`, `joinGapMm`, `movedSegmentIndices`, `dart`, `valid`, and `validationError`. Do not export when `valid` is false.


### Stage 44 Bezier dart interaction
The CAD workbench accepts closed `bezierPath` items for dart closure. Leg picks use `closestPointOnBezierPath` and store `{segmentIndex,t,point}`. Closing calls `closeDartOnBezierPath`, rejects invalid flattened contours, and stores `originalSegments` for exact reopen. This is a rigid-arc closure approximation; tangent continuity and garment-specific dart shaping require further validation.

### Stage 45 — dependent geometry refresh
When a dart is closed or reopened, linked notches are mapped from the previous contour to the updated contour using normalized perimeter position. A linked seam-allowance polygon is removed as stale while piece allowance values remain intact; the operator must regenerate and inspect the cutting contour. This conservative invalidation avoids exporting an obsolete cutting outline.


## 0.46.0 — 46-bosqich
Bir nechta andoza detalini poligon/Bezier geometriyasi, o‘lchovga asoslangan qoidalar va kertik tayanchlari bilan birgalikda gradatsiya qilish uchun `gradePatternPiecesByMeasurements` qo‘shildi. Chok haqi mavjud detallar uchun yangi razmerda chok geometriyasini qayta qurish zarurligi belgilanadi. Tafsilot: `TEST-REPORT-46.md`.


## Stage 47 — size grading overlay (0.47.0)
The production grading panel now previews the generated size series as overlaid SVG contours, using the existing base-point, grading-rule, and size-step inputs. The preview includes per-size legend labels and maximum point displacement. Rules remain operator-defined and must be validated for each garment model. Bezier handle grading and production validation are not yet complete.


## Stage 48 — multi-piece grading and layered DXF (0.48.0)
A production panel now grades multiple pieces from one base measurement set and multiple target-size measurement sets. Polygon pieces and connected Bezier paths are supported, including independently configured vertex and control-handle rules. The resulting seven-size set can be exported into one DXF file with a distinct layer per size and piece. Rules remain operator-defined and must be validated against a real garment block. Seam allowance rebuild is flagged rather than silently assumed.


## Stage 49 — parametric notches and rebuilt seam allowance (0.49.0)
Bezier notches can be anchored by segment index and curve parameter `t`, then repositioned by evaluating the graded segment at the same parameter. Graded polygon and Bezier pieces now attempt to rebuild seam allowance geometry; failed offsets are flagged with an error and are not silently treated as valid. Successful cutting contours are included in multi-size DXF export on separate `SA_` layers. Bezier offsets are flattened approximations and require inspection around tight curves and concave corners.

## Stage 50 — Bezier seam topology audit (0.50.0)

`TikuvCADGeometry.auditBezierPath(segments, closed, tolerance)` reports continuity gaps, zero-length segments, closure gap, self-intersections, flattened length and closed contour area. The audit is tolerance-based and should be paired with visual review for tight curves. Regression tests cover valid, disconnected and self-crossing paths.


## 0.51.0 — Stage 51: sleeve/armhole Bezier seam audit

Added a production-panel workflow for comparing user-supplied front and back armhole Bezier paths against matching sleeve-cap paths for every supplied size. Each pair is graded from the supplied base measurements and per-point rules, then path lengths and tolerance are reported independently. No size chart or grading rule is invented. This is a curve-length fit audit; it does not replace a patternmaker fitting sample or certify fabric-dependent ease.
