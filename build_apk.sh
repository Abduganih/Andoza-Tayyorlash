#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ANDROID_HOME="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
API_LEVEL="${ANDROID_API_LEVEL:-34}"
BUILD_TOOLS_VERSION="${ANDROID_BUILD_TOOLS_VERSION:-34.0.0}"
OUT="${ROOT}/build"
ANDROID_DIR="${ROOT}/android"
ASSETS_DIR="${ROOT}/app/assets"

if [[ -z "$ANDROID_HOME" || ! -d "$ANDROID_HOME" ]]; then
  echo "ERROR: Set ANDROID_HOME (or ANDROID_SDK_ROOT) to an installed Android SDK." >&2
  exit 1
fi
BT="$ANDROID_HOME/build-tools/$BUILD_TOOLS_VERSION"
PLAT="$ANDROID_HOME/platforms/android-$API_LEVEL/android.jar"
for tool in "$BT/aapt2" "$BT/d8" "$BT/zipalign" "$BT/apksigner" "$PLAT"; do
  [[ -e "$tool" ]] || { echo "Missing Android SDK component: $tool" >&2; exit 1; }
done
command -v javac >/dev/null || { echo "ERROR: javac not found; install a JDK." >&2; exit 1; }
command -v zip >/dev/null || { echo "ERROR: zip not found." >&2; exit 1; }

rm -rf "$OUT"
mkdir -p "$OUT/classes" "$OUT/dex"
echo "== 1. Compile resources =="
"$BT/aapt2" compile --dir "$ANDROID_DIR/res" -o "$OUT/res.zip"
echo "== 2. Link manifest and web assets =="
"$BT/aapt2" link -o "$OUT/base.apk" -I "$PLAT" --manifest "$ANDROID_DIR/AndroidManifest.xml" -A "$ASSETS_DIR" --min-sdk-version 21 --target-sdk-version "$API_LEVEL" "$OUT/res.zip"
echo "== 3. Compile Java =="
mapfile -t JAVA_FILES < <(find "$ANDROID_DIR/src" -name '*.java' -print)
(("${#JAVA_FILES[@]}" > 0)) || { echo "No Java source files found." >&2; exit 1; }
javac -source 8 -target 8 -bootclasspath "$PLAT" -classpath "$PLAT" -d "$OUT/classes" "${JAVA_FILES[@]}"
echo "== 4. Convert classes to DEX =="
"$BT/d8" --lib "$PLAT" --min-api 21 --output "$OUT/dex" $(find "$OUT/classes" -name '*.class' -print)
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q -X "$OUT/unsigned.apk" classes.dex)
echo "== 5. Align APK =="
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

if [[ -n "${KEYSTORE_PATH:-}" && -n "${KEYSTORE_PASSWORD:-}" && -n "${KEY_ALIAS:-}" && -n "${KEY_PASSWORD:-}" ]]; then
  echo "== 6. Sign APK =="
  "$BT/apksigner" sign --ks "$KEYSTORE_PATH" --ks-pass "pass:$KEYSTORE_PASSWORD" --key-pass "pass:$KEY_PASSWORD" --ks-key-alias "$KEY_ALIAS" --out "$ROOT/TikuvCAD.apk" "$OUT/aligned.apk"
  "$BT/apksigner" verify --verbose "$ROOT/TikuvCAD.apk"
  echo "Signed APK: $ROOT/TikuvCAD.apk"
else
  cp "$OUT/aligned.apk" "$ROOT/TikuvCAD-unsigned.apk"
  echo "Signing variables not set. Created unsigned APK: $ROOT/TikuvCAD-unsigned.apk"
fi
