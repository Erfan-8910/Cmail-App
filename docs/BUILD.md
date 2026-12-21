<div align="center">

# Building and releasing Cmail for Android

**How the APK is made, on your machine or on GitHub.**

[فارسی](BUILD.fa.md) · [User guide](USAGE.md) · [Back to README](../README.md)

</div>

---

## 🧱 What gets built

The app has two halves:

| Part | Folder | Tech | Output |
|---|---|---|---|
| Glass shell (the whole interface) | `shell/` | React 19, Vite, Tailwind 4, GSAP | `android/app/src/main/assets/shell/` |
| Android host | `android/` | Kotlin, WebView, WorkManager, AlarmManager | `Cmail_<version>.apk` |

The shell is built first and dropped into the app's assets; Gradle then packages it with the Kotlin side.

## 💻 Build on your machine

**You need:** Node 22, JDK 21, and the Android SDK (platform 37 and build-tools; Android Studio installs both).

```bash
git clone https://github.com/Erfan-8910/Cmail-App.git
cd Cmail-App

# 1) the shell
cd shell
npm ci
npx vite build          # writes to ../android/app/src/main/assets/shell
cd ..

# 2) the APK
cd android
./gradlew assembleRelease
```

The APK lands in `android/app/build/outputs/apk/release/`.

**Signing it with your own key:**
```bash
./gradlew assembleRelease \
  -Pandroid.injected.signing.store.file=/path/to/your.jks \
  -Pandroid.injected.signing.store.password=*** \
  -Pandroid.injected.signing.key.alias=*** \
  -Pandroid.injected.signing.key.password=***
```
No key yet? Make one:
```bash
keytool -genkeypair -v -keystore cmail.jks -alias cmail -keyalg RSA -keysize 4096 -validity 10000
```
Keep that file and its passwords safe. Android only accepts an update signed with the same key as the installed app.

**Working on the interface only?** `cd shell && npx vite` gives you a live dev server in the browser. The `window.Native` bridge is mocked there, so native features (alerts, widgets, downloads) are no-ops.

## 🤖 Build on GitHub Actions

[`.github/workflows/build.yml`](../.github/workflows/build.yml) runs on every push to `main`, on pull requests, on `v*` tags, and by hand from the Actions tab.

What it does:
1. Reads `versionName` and `versionCode` from `android/app/build.gradle.kts`.
2. Builds the shell with Node 22.
3. Sets up JDK 21 and the Android SDK, with Gradle caching.
4. Builds a **release APK signed with your key** if the signing secrets are set, otherwise a debug-signed APK with a warning.
5. Writes a summary table: file name, version, size, signing, SHA-256, commit.
6. Uploads the APK and its `.sha256` as an artifact (kept for 30 days).
7. On a `v*` tag, or a manual run with **release** ticked, publishes a GitHub release using [`docs/RELEASE.md`](RELEASE.md) as its notes.

### Signing secrets

Repository → Settings → Secrets and variables → Actions → **New repository secret**:

| Secret | Value |
|---|---|
| `KEYSTORE_BASE64` | Your `.jks` file as base64: `base64 -w0 cmail.jks` |
| `KEYSTORE_PASSWORD` | The keystore password |
| `KEY_ALIAS` | The key alias |
| `KEY_PASSWORD` | The key password |

## 🏷️ Versioning and releasing

Versions follow `1.0.x`. For each release:

1. Bump both numbers in `android/app/build.gradle.kts`. `versionCode` must always go up, or Android refuses the update.
   ```kotlin
   versionCode = 173
   versionName = "1.0.8"
   ```
2. Update `docs/CHANGELOG.md`, `docs/CHANGELOG.fa.md` and `docs/RELEASE.md`.
3. Update the version in `docs/img/badge-version.svg` and the hero images if you like.
4. Commit, then tag:
   ```bash
   git tag v1.0.8 && git push origin v1.0.8
   ```
   Actions builds, signs and publishes the release on its own.

## 🧩 The minimum panel version

The app refuses Cmail panels older than a set version. It lives at the top of the connect section in `shell/src/App.tsx`:

```ts
export const MIN_PANEL = '3.3.0'
```

The panel reports its version from `GET /api/setup/status` (`version` field). The check runs on the connect screen while you type, again when you tap **Connect**, and on every launch in the gate. If you raise the minimum, say so in the release notes, because people on older panels will be asked to update.

## 🗂️ Project map

```
Cmail-App/
├── android/                    Kotlin host app
│   └── app/src/main/
│       ├── java/…              MainActivity, InstantWatch, Heartbeat, MailCheck, Notifier, widgets
│       ├── res/                icons, widget layouts, themes
│       └── assets/shell/       ← built by Vite, not committed
├── shell/                      the glass interface
│   ├── src/App.tsx             splash, connect, version gate, setup, login
│   ├── src/pages/              inbox, reader, compose, settings, mailboxes…
│   ├── src/components/         liquid-glass UI kit
│   └── src/native.ts           the window.Native bridge
├── docs/                       guides, changelog, release notes, artwork
└── .github/workflows/build.yml
```
