# TikuvCAD 0.52.0 APK yig‘ish

GitHub repositoryga loyihani yuklang. GitHub → Actions → Build TikuvCAD APK → Run workflow.
Workflow `npm test`, `npm run check` va `:app:assembleDebug` bajaradi. Muvaffaqiyatli bo‘lsa Artifacts ichidan `TikuvCAD-0.52.0-debug-apk` ni oling.

Mahalliy yig‘ish uchun JDK 17, Android SDK platform 35/build-tools va Gradle 8.9 kerak:
`gradle --no-daemon :app:assembleDebug`

Ushbu ish muhitida SDK va Gradle yo‘qligi sabab APK fayli hozircha ishlab chiqarilmadi.
