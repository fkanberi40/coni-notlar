# Coni Notlar

[ Türkçe rehber ](README.tr.md) · [ Android 1.0 ](https://github.com/fkanberi40/coni-notlar/releases/tag/v1.0.0) · [ 1.1 beta ](https://github.com/fkanberi40/coni-notlar/releases/tag/v1.1.0-beta.1)

A local notebook for Android and Windows. Write formatted notes, pin favorites, search titles and export encrypted backups. No service account needed. Switch between Turkish and English on the PIN screen.

<img src="screenshots/en-setup.png" width="30%" alt="PIN setup"> <img src="screenshots/en-notes.png" width="30%" alt="Note list"> <img src="screenshots/en-editor.png" width="30%" alt="Editor">

*Chromium previews of the bundled interface with sample notes.*

## Which version?

- **1.0** is the original Turkish, offline Android app with no internet permission.
- **1.1 beta** adds English, a Windows desktop app and optional two-way LAN sync. The new Android package installs separately. Keep the original installed until you have verified your backup. The Windows app is unsigned. Both native apps require testing on physical devices.

## Try sync with sample notes

1. Use Android 8+ with current Android System WebView and Windows 10/11 x64 with .NET Framework 4.8 and Edge WebView2 Runtime. Extract the entire Windows ZIP and run ConiNotlar.exe.
2. On one device create a notebook, save the recovery code separately and add a sample note. Select **Backups and sync → Save encrypted backup**. Transfer that .coni file privately to the other device. On its first screen select **Open existing notebook** and enter the backup PIN. Two independent notebooks with the same PIN do not share a key.
3. On a trusted private network open **Backups and sync → Enable sync** on Windows. Allow access only on private networks if prompted. Enter the PC's displayed private IPv4 address in the Android backup panel and enable sync. Do not forward ports.
4. Keep both notebooks unlocked and visible. The phone checks every 15 seconds. Verify that a sample note from each side arrives on the other. Use **Disable sync** on both devices to stop.

The Windows listener uses TCP 41387. The Android INTERNET permission enables local TCP connections. The clients exchange encrypted snapshots using Web Crypto, a separate HKDF-derived key and per-transfer challenges. A holder of the same unlocked backup can sync when the listener is enabled. Use only trusted devices. A six-digit PIN offers limited protection for stolen backups. Text exports are unencrypted.

Simultaneous edits preserve a second version. Move unwanted notes to trash on both devices before purging. A permanent deletion on just one device can be restored from the other. PIN changes and recovery code renewal rotate keys. Back up both sides before re-pairing with a fresh shared backup. Merging into an existing notebook does not change its key.

## Build and test

Use Node.js 22, npm, JDK 21, Android Platform 35, Build Tools 35.0.0, OpenSSL, zip and the .NET 8 SDK. Set ANDROID_HOME. From the repository root:

```sh
npm ci
npm test
npm run build
bash build.sh
dotnet build windows/Coni.csproj -c Release
```

The Android script creates a local signing key in build/keys. Never commit it. Windows reads the HTML embedded at build time. Distribute the entire win-x64 output with the WebView2 SDK license and notices. Automated tests cover the vault, merge behavior and message validation. Native networking is still experimental.

## Help test

[Report a result or suggest an improvement](https://github.com/fkanberi40/coni-notlar/issues/new?template=feedback.md). Use fictional notes. Do not post private files, network addresses, PINs or recovery codes.

[MIT](LICENSE). Dependencies retain their own licenses.
