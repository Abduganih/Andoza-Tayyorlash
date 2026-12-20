# TikuvCAD 0.53.6 Stage76 — APK build

## Local build prerequisites
- JDK 17
- Android SDK Platform 35 and Build Tools 35.0.0
- Gradle 8.9

Run from the project root:
```sh
npm test
npm run check
gradle --no-daemon :app:assembleDebug
```

Output:
`app/build/outputs/apk/debug/app-debug.apk`

## Build on GitHub Actions
1. Upload/push this project to a GitHub repository.
2. Open the repository's **Actions** tab.
3. Select **Build TikuvCAD 0.53.6 Stage76 debug APK**.
4. Press **Run workflow**.
5. When the run succeeds, open it and download artifact **TikuvCAD-0.53.6-stage76-debug-apk**.

The debug APK is signed with the standard debug key and can be installed for testing. It is not a Play Store release. A release APK requires a persistent signing keystore.

## Build environment limitation in this session
This workspace has JDK 21 but no Gradle executable, Android SDK, or `android.jar`, so the APK cannot be compiled in this container. The GitHub Actions workflow provisions JDK 17, Gradle 8.9 and Android SDK 35 and verifies the exact package/version before uploading the APK.
