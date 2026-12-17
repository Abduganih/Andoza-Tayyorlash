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


## Gemini yordamchilari

- **Gemini Live** tugmasi rasmiy Gemini Android ilovasini ochadi. Ekranni ulashish Gemini Live ichida foydalanuvchi tomonidan boshlanadi va Android ruxsati talab qilinadi.
- **Joriy andozani Gemini tahlil qilsin** tugmasi o‘lchovlar xulosasi va joriy SVG chizmasini Android ulashish oynasiga beradi. Gemini’ni tanlab, tahlil so‘rovini yuborish mumkin.
- Bu imkoniyatlar uchun Gemini ilovasi/hisobi, internet va foydalanuvchi roziligi kerak. AI javobi konstruktiv nazorat o‘rnini bosmaydi.
- Ushbu branchdagi o‘zgarishlar hali APK’da yig‘ilib, haqiqiy Android qurilmada sinovdan o‘tishi kerak.
