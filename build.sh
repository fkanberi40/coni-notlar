#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-$PWD/../sdk}"
BT="${BUILD_TOOLS:-$SDK/build-tools/35.0.0}"
JAR="$SDK/platforms/android-35/android.jar"
if test -d "$SDK/android-15"; then BT="$SDK/android-15"; JAR="$SDK/android-35/android.jar"; fi
export PATH="$BT:$PATH"
umask 077
mkdir -p build/{classes,dex,keys}
find build/classes -type f -name "*.class" -delete
node build.mjs
aapt2 compile --dir res -o build/res.zip
aapt2 link --manifest AndroidManifest.xml -I "$JAR" -A assets -o build/base.apk build/res.zip
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 -bootclasspath "$BT/core-lambda-stubs.jar:$JAR" -d build/classes java/*.java
d8 --min-api 26 --lib "$JAR" --output build/dex $(find build/classes -name '*.class')
(cd build/dex; zip -q ../base.apk classes.dex)
zipalign -f 4 build/base.apk build/aligned.apk
if [ ! -f build/keys/release.p12 ]; then
 openssl rand -hex 32 > build/keys/pass
 keytool -genkeypair -storetype PKCS12 -keystore build/keys/release.p12 -storepass:file build/keys/pass -alias coni -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Coni Notlar'
fi
apksigner sign --ks build/keys/release.p12 --ks-pass file:build/keys/pass --out build/Coni-Notlar-1.1-beta.apk build/aligned.apk
apksigner verify --verbose build/Coni-Notlar-1.1-beta.apk
aapt dump badging build/Coni-Notlar-1.1-beta.apk | sed -n "1,18p"
