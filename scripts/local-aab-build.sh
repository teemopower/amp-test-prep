#!/usr/bin/env bash
# Local signed release AAB build for A&P Test Prep (Android only).
#
# Usage:
#   AMP_KEYSTORE_PASSWORD='<secret>' scripts/local-aab-build.sh
#
# The keystore password comes ONLY from the environment. It is never written
# to any file by this script (not gradle.properties, not the keystore
# config, nowhere). The script prints it once at the end so the operator
# can record it in the handoff — it exists nowhere on disk.
#
# What it does:
#   1. Creates ~/workspace/keystores/amp-test-prep-release.keystore if
#      missing (alias amp-test-prep, RSA 2048, validity 10000 days).
#   2. Installs the Android SDK (cmdline-tools + platform-tools +
#      platforms;android-35 + build-tools;35.0.0) under
#      ~/workspace/.android-sdk if missing.
#   3. Runs `expo prebuild --platform android` (generates android/).
#   4. Runs `./gradlew bundleRelease` (unsigned), then signs the AAB with
#      apksigner + zipalign and verifies it.
#   5. Copies the signed AAB to ./build/app-release-v1.aab
#
# The normal build route is Codemagic (see codemagic.yaml); this script is
# the local fallback when Codemagic is unavailable.
set -euo pipefail

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
KEYSTORE="$HOME/workspace/keystores/amp-test-prep-release.keystore"
ALIAS="amp-test-prep"
SDK_DIR="$HOME/workspace/.android-sdk"
OUT="$APP_DIR/build/app-release-v1.aab"

if [ -z "${AMP_KEYSTORE_PASSWORD:-}" ]; then
  echo "ERROR: AMP_KEYSTORE_PASSWORD is not set (pass it in the environment)." >&2
  exit 1
fi

mkdir -p "$HOME/workspace/keystores" "$APP_DIR/build"

# --- 0. Egress proxy (Java tools don't read env proxy vars) ----------------
# The VM reaches the internet via http://hatch-egress-proxy:3128 (see
# $https_proxy). curl/Node honor it; sdkmanager and Gradle need explicit
# -D flags. Credentials are parsed from the environment, never printed.
if [ -n "${https_proxy:-}" ]; then
  read -r PROXY_HOST PROXY_PORT PROXY_USER PROXY_PASS <<EOF
$(python3 -c "
import os
from urllib.parse import urlparse
u = urlparse(os.environ['https_proxy'])
print(u.hostname or '', u.port or '', u.username or '', u.password or '')
")
EOF
  export JAVA_OPTS="-Djava.net.preferIPv4Stack=true -Dhttps.proxyHost=$PROXY_HOST -Dhttps.proxyPort=$PROXY_PORT -Dhttps.proxyUser=$PROXY_USER -Dhttps.proxyPassword=$PROXY_PASS -Dhttp.proxyHost=$PROXY_HOST -Dhttp.proxyPort=$PROXY_PORT -Dhttp.proxyUser=$PROXY_USER -Dhttp.proxyPassword=$PROXY_PASS"
  # NOTE: nonProxyHosts MUST be set explicitly — Gradle's HttpClient does not
  # inherit the JDK's default (localhost|127.*), so without this the local
  # Maven proxy requests are sent to the egress proxy and fail. "localhost"
  # (no pipe) matches because the proxy URLs use the localhost hostname.
  GRADLE_PROXY_ARGS="-Dhttps.proxyHost=$PROXY_HOST -Dhttps.proxyPort=$PROXY_PORT -Dhttps.proxyUser=$PROXY_USER -Dhttps.proxyPassword=$PROXY_PASS -Dhttp.proxyHost=$PROXY_HOST -Dhttp.proxyPort=$PROXY_PORT -Dhttp.proxyUser=$PROXY_USER -Dhttp.proxyPassword=$PROXY_PASS -Dhttps.nonProxyHosts=localhost -Dhttp.nonProxyHosts=localhost"
else
  GRADLE_PROXY_ARGS=""
fi

# --- 1. Keystore ---------------------------------------------------------
if [ ! -f "$KEYSTORE" ]; then
  echo "==> Creating release keystore $KEYSTORE"
  keytool -genkeypair -v \
    -keystore "$KEYSTORE" -alias "$ALIAS" -keyalg RSA -keysize 2048 \
    -validity 10000 \
    -dname "CN=Jimmy Kim, O=Adaptation Apps, C=US" \
    -storepass "$AMP_KEYSTORE_PASSWORD" -keypass "$AMP_KEYSTORE_PASSWORD"
  # Print the password NOW (once) so it survives even if a later step
  # fails — it is stored nowhere on disk; the operator records it here.
  echo "KEYSTORE PASSWORD (record now — stored nowhere on disk): $AMP_KEYSTORE_PASSWORD"
fi
chmod 600 "$KEYSTORE"
echo "==> Keystore fingerprints:"
keytool -list -v -keystore "$KEYSTORE" -alias "$ALIAS" \
  -storepass "$AMP_KEYSTORE_PASSWORD" | grep -E "Alias|SHA1:|SHA256:|Valid from"

# --- 2. Android SDK ------------------------------------------------------
export ANDROID_HOME="$SDK_DIR"
export ANDROID_SDK_ROOT="$SDK_DIR"
export GRADLE_USER_HOME=/home/hatch/.gradle
export PATH="$SDK_DIR/cmdline-tools/latest/bin:$SDK_DIR/platform-tools:$PATH"
if [ ! -x "$SDK_DIR/cmdline-tools/latest/bin/sdkmanager" ]; then
  echo "==> Installing Android cmdline-tools"
  mkdir -p "$SDK_DIR/cmdline-tools"
  cd /tmp
  for ver in 13131334 11076708; do
    if curl -fsSL -o cmdtools.zip "https://dl.google.com/android/repository/commandlinetools-linux-${ver}_latest.zip"; then
      echo "downloaded commandlinetools $ver"; break
    fi
    echo "commandlinetools $ver not found, trying older..."
  done
  unzip -q -o cmdtools.zip -d "$SDK_DIR/cmdline-tools/tmp"
  mkdir -p "$SDK_DIR/cmdline-tools/latest"
  mv "$SDK_DIR/cmdline-tools/tmp/cmdline-tools/"* "$SDK_DIR/cmdline-tools/latest/"
  rm -rf "$SDK_DIR/cmdline-tools/tmp" cmdtools.zip
fi
echo "==> Installing SDK packages via curl (sdkmanager cannot use this VM's proxy: JDK HttpURLConnection tunneling fails)"
# Licenses (standard hashes sdkmanager would write on accept)
mkdir -p "$SDK_DIR/licenses"
printf '8933bad161af4178b1185d1a37fbf41ea5269c55\nd56f5187479451eabf01fb78af6dfcb131a6481e\n24333f8a63b6825a656882fa2f249289eb8b0f91c9b4904d2c6c0c41d5f4be2aea3\n' > "$SDK_DIR/licenses/android-sdk-license"
dl() { # dl <url> <dest-dir> [top-dir-to-keep]
  local url="$1" dest="$2"
  echo "  downloading $(basename "$url")"
  curl -fsSL -o /tmp/sdk-dl.zip "$url"
  mkdir -p "$dest"
  unzip -q -o /tmp/sdk-dl.zip -d "$dest"
  rm -f /tmp/sdk-dl.zip
}
[ -d "$SDK_DIR/platform-tools" ] || dl "https://dl.google.com/android/repository/platform-tools-latest-linux.zip" "$SDK_DIR"
if [ ! -d "$SDK_DIR/build-tools/35.0.0" ]; then
  dl "https://dl.google.com/android/repository/build-tools_r35_linux.zip" /tmp/bt-tmp
  # zip extracts to a single versioned dir; move it into place
  mkdir -p "$SDK_DIR/build-tools/35.0.0"
  shopt -s dotglob
  inner="$(ls -d /tmp/bt-tmp/*/ | head -1)"
  mv "$inner"* "$SDK_DIR/build-tools/35.0.0/" 2>/dev/null || mv /tmp/bt-tmp/* "$SDK_DIR/build-tools/35.0.0/"
  rm -rf /tmp/bt-tmp
fi
if [ ! -f "$SDK_DIR/platforms/android-35/android.jar" ]; then
  echo "  resolving android-35 platform zip from repository2-1.xml"
  curl -fsSL -o /tmp/repo2.xml "https://dl.google.com/android/repository/repository2-1.xml"
  PZIP="$(python3 -c "
import re
x = open('/tmp/repo2.xml').read()
m = re.search(r'<revision>.*?</revision>\s*<archives>\s*<archive[^>]*>\s*<url>(android-35[^<]*\.zip)</url>', x, re.S)
print(m.group(1) if m else 'platform-35-ext15_r01.zip')
")"
  echo "  platform zip: $PZIP"
  dl "https://dl.google.com/android/repository/$PZIP" "$SDK_DIR/platforms/android-35"
  # The platform zip extracts with a single top-level dir (android-35-ext15);
  # AGP expects android.jar directly under platforms/android-35/.
  inner="$(find "$SDK_DIR/platforms/android-35" -maxdepth 1 -mindepth 1 -type d | head -1)"
  if [ -n "$inner" ] && [ -f "$inner/android.jar" ]; then
    mv "$inner"/* "$SDK_DIR/platforms/android-35/"
    rmdir "$inner"
  fi
  rm -f /tmp/repo2.xml
fi
ls "$SDK_DIR"

# --- 3. Prebuild ---------------------------------------------------------
cd "$APP_DIR"
echo "==> expo prebuild (android)"
rm -rf android
npx expo prebuild --platform android --non-interactive

# --- 3b. Local Maven proxy (Gradle cannot fetch through this VM's proxy) --
mkdir -p "$GRADLE_USER_HOME/init.d"
cp "$APP_DIR/scripts/gradle-init/maven-proxy.gradle" "$GRADLE_USER_HOME/init.d/maven-proxy.gradle"
if ! curl -fsS -o /dev/null --max-time 5 "http://127.0.0.1:18080/central/" 2>/dev/null; then
  echo "==> Starting local Maven proxy (port 18080)"
  nohup python3 "$APP_DIR/scripts/maven-proxy.py" > /tmp/maven-proxy.log 2>&1 &
  for i in $(seq 1 20); do
    curl -fsS -o /dev/null --max-time 3 "http://127.0.0.1:18080/central/" 2>/dev/null && break
    sleep 1
  done
fi

# --- 4. Gradle build (unsigned) ------------------------------------------
# The Gradle wrapper cannot download its distribution here (same JDK
# HttpURLConnection proxy failure), so fetch it with curl and run it
# directly. Version is pinned by the prebuild template.
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-21-openjdk-amd64}"
export GRADLE_OPTS="-Djava.net.preferIPv4Stack=true -Xmx2048m -XX:MaxMetaspaceSize=512m"
cd "$APP_DIR/android"
GVER="$(grep -o 'gradle-[0-9.]*-bin' gradle/wrapper/gradle-wrapper.properties | head -1 | sed 's/gradle-//;s/-bin//')"
echo "==> Gradle version from wrapper: $GVER"
GDIST="$HOME/workspace/.gradle-dist/gradle-$GVER"
if [ ! -x "$GDIST/bin/gradle" ]; then
  echo "  downloading gradle-$GVER via curl"
  curl -fsSL -o /tmp/gradle.zip "https://services.gradle.org/distributions/gradle-$GVER-bin.zip"
  mkdir -p "$HOME/workspace/.gradle-dist"
  unzip -q -o /tmp/gradle.zip -d "$HOME/workspace/.gradle-dist"
  rm -f /tmp/gradle.zip
fi
echo "==> gradle bundleRelease"
"$GDIST/bin/gradle" bundleRelease --max-workers=2 --console=plain $GRADLE_PROXY_ARGS

UNSIGNED="app/build/outputs/bundle/release/app-release.aab"
[ -f "$UNSIGNED" ] || { echo "ERROR: unsigned AAB not produced" >&2; exit 1; }

# --- 5. Sign + verify ----------------------------------------------------
BT="$SDK_DIR/build-tools/35.0.0"
ALIGNED="/tmp/app-release-aligned.aab"
"$BT/zipalign" -f 4 "$UNSIGNED" "$ALIGNED"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-key-alias "$ALIAS" \
  --ks-pass "pass:$AMP_KEYSTORE_PASSWORD" --key-pass "pass:$AMP_KEYSTORE_PASSWORD" \
  --out "$OUT" "$ALIGNED"
rm -f "$ALIGNED"
echo "==> Verifying signed AAB"
"$BT/apksigner" verify --print-certs "$OUT"
unzip -l "$OUT" | head -20
echo "==> Manifest (versionCode / package):"
"$BT/aapt2" dump xmltree "$OUT" --file base/manifest/AndroidManifest.xml 2>/dev/null | grep -E "versionCode|versionName|package" | head -5 || true
ls -la "$OUT"
file "$OUT"

echo
echo "================================================================"
echo "SIGNED AAB: $OUT"
echo "KEYSTORE PASSWORD (record this now — it is stored nowhere on disk):"
echo "  $AMP_KEYSTORE_PASSWORD"
echo "================================================================"