# TikuvCAD

TikuvCAD — oʻlchovlardan kiyim andozalarini SVG formatida chizish uchun Android WebView ilovasi.

## Tarkib
- `app/assets/index.html`, `style.css`, `app.js`, `patterns.js`: foydalanuvchi interfeysi va andoza chizish dvigateli.
- `android/`: Android manifest, resurslar va Java WebView ko'prigi.
- `test/pattern_test.js`: andoza geometriyasi va yoqa-boʻyin choklari uchun Node.js sinovlari.
- `build_apk.sh`: Android SDK vositalari bilan APK yigʻish skripti.
- `.github/workflows/build-apk.yml`: GitHub Actions orqali APK yigʻish va artifact sifatida saqlash.

## Sinov natijasi
Yuklangan arxivdagi asl test skripti lokal tekshiruvda bajarildi:
- 4 oʻlchov guruhi × 5 andoza = 20 kombinatsiya muvaffaqiyatli.
- Yoqa-boʻyin choklari mosligi sinovlari muvaffaqiyatli.
- Kichik va katta oʻlchovlar bilan qoʻshimcha sinovlar muvaffaqiyatli.

## Professional CAD geometriya yadrosi

`app/assets/geometry-core.js` — millimetr birliklarida ishlaydigan mustaqil geometriya moduli. Unda:
- vektor va nuqta amallari, chiziqlar kesishmasi;
- kesma kesishmasi va proyeksiya;
- kubik Bezier nuqtasi va egri uzunligi;
- poliliniya uzunligi, poligon yuzi va chegarasi;
- polyline offset (miter limit bilan), trim va extend;
- snap, nuqtalar gradatsiyasi va chok uzunligini taqqoslash mavjud.

Sinov: `node test/geometry_core_test.js`. Bu modul hozircha mavjud eskiz chizish formulalarini avtomatik almashtirmaydi; keyingi bosqichda CAD asboblari shu yadroga ulanadi. Millimetr birliklari qat’iy saqlanadi.

## APK yigʻish
GitHub Actions workflow `main` branchga push bo'lganda ishga tushishi kerak. U Android SDK 34 va JDK 17 dan foydalanadi, vaqtinchalik CI kaliti bilan APK imzolaydi va `TikuvCAD-debug-apk` artifact yaratadi.

Lokal yigʻish uchun Android SDK, JDK va zip utilitasi kerak. `ANDROID_HOME` yoki `ANDROID_SDK_ROOT` ni sozlang. Release uchun shaxsiy signing key ishlating; CI kaliti faqat vaqtinchalik sinov buildi uchun.

## Hozirgi cheklovlar
- Loyiha hozircha Android Studio/Gradle loyihasi emas; APK past darajadagi Android SDK vositalari bilan yigʻiladi.
- Andoza formulalari ishlab chiqarishdan oldin tikuv texnologi tomonidan haqiqiy namunalar bilan tekshirilishi kerak.
- PDF chiqarish Android chop etish oynasiga bogʻliq; SVG eksport alohida mavjud.

## Ishga tushirish (veb qismi)
`app/assets/index.html` faylini brauzerda ochish mumkin. Android ilovasi WebView orqali shu sahifani yuklaydi.

## Litsenziya
Loyiha egasi litsenziyani alohida belgilamaguncha barcha huquqlar saqlanadi.

## Ishlab chiqarish rejalashtirish (yangi modul)

`production-engine.js` quyidagilarni bajaradi:
- andoza nuqtalariga o‘lchov farqi bo‘yicha X/Y gradatsiya qoidalarini qo‘llash;
- ikki chokning uzunligini solishtirish va ruxsat etilgan farqni tekshirish;
- detal o‘lchamlari bo‘yicha qatorli, to‘g‘ri-to‘rtburchak taxminiy marker joylashtirish;
- buyurtmani bichish partiyalariga bo‘lish;
- buyurtma miqdori va chiqit foizi bo‘yicha materiallar ro‘yxatini (BOM) hisoblash.

Marker natijasi hozircha haqiqiy egri konturlarni joylashtiruvchi nesting emas: u kiritilgan en/bo‘y chegaralaridan foydalanadi. Tanda yo‘nalishi va mato naqshini to‘liq hisobga olish, avtomatik kontur nesting, barcha kiyim konstruktori formulalari, professional 3D draping va AI rasm tahlili alohida ishlab chiqish hamda haqiqiy namuna sinovini talab qiladi. Bu funksiyalar mavjud deb ko‘rsatilmaydi.


## Kontur marker prototipi

`nesting-engine.js` ko‘pburchak konturlarni tekshiradi, miqdor va tanda yo‘nalishini hisobga oladi, panjara-qadamli joylashtirish va taxminiy mato sarfini qaytaradi. Bu hali sanoat darajasidagi optimallashtirilgan nesting emas; qidiruv qadami va cheklangan aylantirish sabab eng yaxshi yechim kafolatlanmaydi. Ishlab chiqarishdan oldin marker natijasini tekshirish zarur.


### Andoza sifat nazorati
CAD sifat nazorati yopiq konturlar geometriyasini, takroriy IDlarni, nol uzunlikdagi tanda chizig‘ini, tanda chizig‘ining detal ichida joylashishini va kertikning konturga yaqinligini tekshiradi. Bu avtomatik tekshiruv konstruktiv o‘lchamlar, chok haqi va tikilgan namunani andazachi tasdiqlashining o‘rnini bosmaydi.
