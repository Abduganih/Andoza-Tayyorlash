# TikuvCAD

TikuvCAD — oʻlchovlardan kiyim andozalarini SVG formatida chizish uchun Android WebView ilovasi.

## Tarkib
- `app/assets/index.html`, `style.css`, `app.js`, `patterns.js`: foydalanuvchi interfeysi va andoza chizish dvigateli.
- `android/`: Android manifest, resurslar va Java WebView ko'prigi.
- `test/`: andoza geometriyasi va yoqa-boʻyin choklari uchun Node.js sinovlari.
- `build_apk.sh`: past darajadagi Android SDK vositalari bilan APK yigʻish skripti.

## Sinov
Arxivdagi `node test/pattern_test.js` sinovi tekshiruv muhitida bajarildi:
- 4 oʻlchov guruhi × 5 andoza = 20 kombinatsiya muvaffaqiyatli.
- Yoqa-boʻyin choklari mosligi sinovlari muvaffaqiyatli.
- Kichik va katta oʻlchovlar bilan qoʻshimcha sinovlar muvaffaqiyatli.

## Hozirgi cheklovlar va keyingi ishlar
- Bu manba hozircha Android Studio/Gradle loyihasi emas; Gradle build fayllari va GitHub Actions APK workflow hali kerak.
- `build_apk.sh` ichida SDK va loyiha yoʻllari `/home/user` ga qattiq bogʻlangan; uni ko'chma qilish kerak.
- `javac` xatolarini skript yashirib yuborishi mumkin; build jarayonida xatolarni yashirmaslik kerak.
- Andoza formulalari ishlab chiqarishdan oldin tikuv texnologi tomonidan haqiqiy namunalar bilan tekshirilishi kerak.

## Ishga tushirish (veb qismi)
`app/assets/index.html` faylini brauzerda ochish mumkin. Toʻliq Android APK uchun Android build konfiguratsiyasi qoʻshilishi kerak.

## Litsenziya
Loyiha egasi litsenziyani alohida belgilamaguncha barcha huquqlar saqlanadi.
