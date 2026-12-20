# TikuvCAD 0.51.0 — APK yig‘ish

## Avtomatik GitHub Actions
1. Ushbu ZIP ichidagi loyihani GitHub repository `main` yoki `master` branchiga yuklang.
2. GitHub → Actions → Build TikuvCAD APK → Run workflow ni bosing.
3. `npm test` va `npm run check` muvaffaqiyatli tugagach, `Build debug APK` bajariladi.
4. Workflow muvaffaqiyatli tugasa, Artifacts ichidan `TikuvCAD-0.51.0-debug-apk` ni yuklab oling.
5. Arxiv ichidagi `app-debug.apk` ni Android qurilmaga o‘rnating.

## Mahalliy muhit
JDK 17, Android SDK (platform 35 va build-tools), Gradle 8.9 talab qilinadi.
Buyruq: `gradle --no-daemon :app:assembleDebug`
APK yo‘li: `app/build/outputs/apk/debug/app-debug.apk`

Eslatma: Ushbu ish muhiti ichida Android SDK va Gradle wrapper mavjud emas. Shu sabab APKni bu yerda yig‘ish yoki qurilmada sinash tasdiqlanmagan. GitHub Actions workflow APK yig‘ish uchun sozlangan.
