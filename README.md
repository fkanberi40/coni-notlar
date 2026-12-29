# Coni Notlar

[ Türkçe kullanım ve kurulum ](README.tr.md)

Coni Notlar is a Turkish-language, offline notebook for Android 8.0 and later.
Write and search notes, pin important entries, and move a notebook between
devices using a file. There is no account, server or automatic sync.

## First use

1. Choose a six-digit PIN. Keep the recovery code somewhere separate from your phone.
2. Create a note and return to the list. Only the title appears in the list.
3. Open **Cihazdaki notlar ve yedekler** to export a .coni backup.
   To restore it on a new installation, choose **Mevcut defteri aç** and enter
   the PIN that was in use when the backup was made.

## Storage and limitations

The Android shell loads a bundled React interface in WebView. The manifest
requests no internet permission. The notebook is stored locally using Web Crypto
(AES-GCM and PBKDF2). A six-digit PIN offers limited protection if someone
obtains the file. Keep backups private. Individual text exports are unencrypted.

Clearing app data or uninstalling can erase your only copy. Verify a backup
before switching installations. Each fresh build directory generates a new
signing key, so a local build may be unable to update a previously installed APK.

## Build from source

Use Linux with Node.js 22, npm, JDK 21, Android SDK Platform 35, Build Tools
35.0.0, OpenSSL and zip. Set ANDROID_HOME to your SDK directory.

```sh
npm ci
npm test
npm run build
bash build.sh
```

The web build produces `assets/index.html`. The Android build regenerates
that file and signs and verifies `build/Coni-Notlar-1.0.apk`.
Use an up-to-date Android System WebView. File import and export require
the Android bridge in `java/Main.java`.

## Contributing

Run the tests and build before opening a pull request. For Android changes,
check create, lock, reopen and backup/restore on a test notebook. Include
Android and WebView versions in bug reports. Never attach personal notebooks,
PINs, recovery codes or signing files.

## License

[MIT](LICENSE). Dependencies retain their own licenses.
