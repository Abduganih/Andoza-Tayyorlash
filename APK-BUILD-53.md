# TikuvCAD 0.53.1 — Android build status

- Source version: 0.53.1
- Android versionCode: 54
- Android versionName: 0.53.1
- Android applicationId: uz.tikuvcad.app
- minSdk: 23; compileSdk/targetSdk: 35
- The full source regression suite must pass before packaging.
- This archive is SOURCE CODE, not an APK.
- Build the debug APK on an Android SDK-equipped runner with:
  `gradle --no-daemon :app:assembleDebug`
- Expected output: `app/build/outputs/apk/debug/app-debug.apk`

This environment currently has no Android SDK/android.jar and no Gradle executable,
so it cannot produce or validate a new APK locally. Do not distribute an older
QC APK as if it contained this 0.53.1 source.
