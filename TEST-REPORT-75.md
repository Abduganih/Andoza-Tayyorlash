# TikuvCAD Stage 75 test report

- `node --check server/ai-proxy.mjs`: PASS
- `node --check app/src/main/assets/www/app.js`: PASS
- `node --check assets/app.js`: PASS
- `node tests/regression.test.js`: PASS
- Proxy smoke test: invalid bearer token rejected with HTTP 401
- Proxy smoke test: unapproved Origin rejected with HTTP 403
- Packaged Android web assets match source assets: PASS
- APK build: NOT RUN; Android SDK/Gradle unavailable in this environment
