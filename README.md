# TikuvCAD Android — 0.53.1

Android Kotlin/WebView ilovasi. Package: `uz.tikuvcad.app`; `versionCode=54`; `versionName=0.53.1`; `minSdk=23`; `compileSdk=35`; JDK 17; Android Gradle Plugin 8.7.3; Gradle 8.9.

## Manba testlari

```bash
npm test
npm run check
```

## Android APK yig'ish

Loyiha ichida `.github/workflows/build-apk.yml` mavjud. GitHub Actions `push` yoki `workflow_dispatch` orqali ishga tushadi; avval Node regressiya testlari va syntax tekshiruvlarini bajaradi, keyin Android debug APK yig'adi va `TikuvCAD-0.53.1-debug-apk` nomli artifact sifatida saqlaydi.

### Termux orqali alohida branch'ga joylash

1. ZIP'ni chiqarib, `TikuvCAD-0.53.1` papkasiga kiring.
2. Termux'da `pkg install git` buyrug'ini bajaring va GitHub autentifikatsiyasi sozlanganini tekshiring.
3. Quyidagini bajaring:

```bash
bash publish-to-github.sh
```

Skript mavjud `main` branch'ni o'zgartirmaydi. `build/tikuvcad-0.53.1-android` nomli alohida branch yaratib, shu manbani yuboradi. GitHub push ruxsati talab qilinadi. Skript token yoki parolni faylga yozmaydi.

So'ng GitHub → Actions → **Build TikuvCAD 0.53.1 APK** natijasini oching. Faqat muvaffaqiyatli build'dan keyin artifact ichidan `app-debug.apk` yuklab olinadi.

## Holat va cheklovlar

`npm test` va `npm run check` ushbu manba arxivida PASS. Bu Android APK kompilyatsiya qilinganini anglatmaydi. Hozirgi ish muhitida Android SDK, `android.jar` va Gradle yo'q; shu sababli bu yerda APK build/install/device test bajarilmagan.

Marker moduli hozir kontur/uch nuqta moslashtirishli bottom-left qidiruvi va panjara fallback'dan foydalanadi; u sanoat darajasidagi optimal nesting emas. DXF qo'llab-quvvatlashi ham to'liq AAMA/ASTM PDS standarti degani emas. Ishlab chiqarishdan oldin o'lcham, chok, gradatsiya, marker va eksportni real CAD hamda tikuv namunalarida tekshirish zarur.


## AI chat workspace — Stage 82

- AI chat yuqorisidagi katta tanishtiruv banneri olib tashlandi; ixcham sarlavha qoldirildi.
- Suhbat oynasi telefon ekranidan ko‘proq foydalanadi; kengaytirish tugmasi vaqtincha to‘liq ekran ko‘rinishini yoqadi.
- Shim, ko‘ylak, sport kiyimi va yeng/yoqa uchun tezkor buyruqlar qo‘shildi.
- Enter yuboradi, Shift+Enter yangi qator kiritadi; chatni tozalash tasdiq so‘raydi.
- Android ichidagi `app/src/main/assets/www` nusxalari `assets/` manbalari bilan regressiya testida tekshiriladi.
- Qurilma sinovi va APK build natijasi alohida tasdiqlanishi kerak.


## Unified AI center

TikuvCAD AI now provides one conversation interface with a provider selector for Gemini, ChatGPT-compatible OpenRouter routing, Claude, Meta Llama, Microsoft Phi, DeepSeek, Grok and Perplexity Sonar. Gemini continues to use the existing GEMINI_API_KEY. Other providers require OPENROUTER_API_KEY in the server environment; provider API credentials are never stored in the Android app. Microsoft Copilot selection routes to the Microsoft Phi model through OpenRouter and is not the Copilot consumer service itself.
