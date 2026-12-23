<div align="center">

<img src="docs/img/hero-v2-en.svg" width="100%" alt="Cmail for Android — your own glass mailbox, on your own Cloudflare, in your pocket">

<br>

<img src="docs/img/splash.gif" width="230" alt="The 3D opening: tile, C and envelope settle into the logo">

# Cmail for Android

[![Version](docs/img/badge-version.svg)](../../releases/latest)
[![Android](docs/img/badge-android.svg)](#-requirements)
[![Panel](docs/img/badge-panel.svg)](https://github.com/Erfan-8910/Cmail/releases/latest)
[![UI](docs/img/badge-ui.svg)](#-under-the-glass)
[![License](docs/img/badge-license.svg)](LICENSE)
[![Build](https://github.com/Erfan-8910/Cmail-App/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/Erfan-8910/Cmail-App/actions/workflows/build.yml)

> [!NOTE]
> **1.0.8 is the first public release.** Welcome aboard.

**Your Cmail panel, rebuilt for your thumb.** Gmail's calm layout, Cmail's liquid glass, alerts the moment mail lands, and nobody standing between you and your own Cloudflare.

<a href="../../releases/latest"><img src="https://img.shields.io/badge/Download-APK%201.0.8-2fbf71?style=for-the-badge&logo=android&logoColor=white" alt="Download the APK"></a>
&nbsp;
<a href="docs/USAGE.md"><img src="https://img.shields.io/badge/Read-the%20guide-0b1712?style=for-the-badge&logo=bookstack&logoColor=white" alt="Read the guide"></a>

> [!CAUTION]
> **Install only from this repository.** The official APK is published only on this repository's [Releases](../../releases/latest) page. See the [disclaimer](#%EF%B8%8F-disclaimer).

[Quick start](#-quick-start) · [Guide](docs/USAGE.md) · [Build](docs/BUILD.md) · [Changelog](docs/CHANGELOG.md) · [The panel](https://github.com/Erfan-8910/Cmail) · [فارسی](README.fa.md) · [简体中文](README.zh-CN.md)

</div>

---

## What is this?

[Cmail](https://github.com/Erfan-8910/Cmail) starts from a simple question: **why pay rent for a mailbox?** It is a full mail system that lives inside the Cloudflare account you already have. One Worker, one D1 database, no servers to look after.

**Cmail for Android is that system in your pocket.** Give it your panel's address once and everything is there: every mailbox, folder, note, 2FA code and guest you've shared with. It talks to **your** panel and nothing else. No middleman server ever sees a single letter.

<div align="center">

| **Night** | **Day** | **One letter** | **Music** |
|---|---|---|---|
| <img src="docs/img/en/inbox-dark.png" width="200" alt="Inbox at night"> | <img src="docs/img/en/inbox-light.png" width="200" alt="Inbox by day"> | <img src="docs/img/en/reader.png" width="200" alt="Reading a letter"> | <img src="docs/img/en/player.png" width="200" alt="Music player"> |

</div>

## 🚀 Quick start

| Step | What to do |
|:---:|---|
| **1** | Make sure your panel runs **Cmail 3.3.0 or newer**. Not sure? Open your panel, the version sits in its footer and Settings. [Update it here.](https://github.com/Erfan-8910/Cmail/releases/latest) |
| **2** | Download [`Cmail_1.0.8.apk`](../../releases/latest) and open it on your phone. Allow installs from this source if Android asks. |
| **3** | Pick your language, swipe through the short intro, and type your panel's address, for example `mail.example.com` or `cmail.you.workers.dev`. A green tick means the app found a compatible Cmail. |
| **4** | Sign in as admin, or tap **Shared access** if someone gave you a guest login. Turn on alerts when the app offers. Done. |

> [!TIP]
> No panel yet? Tap **I need one** on the connect screen. The app walks you through deploying Cmail on a free Cloudflare account, step by step.

## 🧩 Compatibility

| Cmail panel | App 1.0.8 |
|---|---|
| **3.3.0** and newer | ✅ Fully supported |
| 3.2.x and older | ⛔ Refused, with a button to the latest panel release |
| Address that isn't Cmail | ⛔ "That address answered, but it is not Cmail" |

The check happens twice: while you type the address, and every time the app opens. Update your panel and tap **Retry**; you don't need to reinstall anything.

## 📬 Mail, the way your thumb expects
| | |
|---|---|
| 📥 **A Gmail-shaped inbox** | Floating search, the account circle on top with a live badge for mail that landed in **your other mailboxes**, filter chips (Unread · Starred · Attachments · Sent · Noted), day sections, and a Compose button that shrinks to a circle as you scroll. |
| 👤 **Real faces** | Every sender wears their real picture when one exists — their Gravatar, their company's signed BIMI mark, or their site's icon — filling the circle edge to edge like Gmail. No picture? A clean letter avatar in one of 18 distinct colours, the same colour everywhere, even in notifications. |
| 👆 **Swipe it away** | Swipe left to delete, right to mark read (both configurable), long-press for a full menu, pull to refresh. |
| 📄 **A letter is a page** | HTML mail renders sanitized in a sandboxed frame that grows to its full height, `cid:` pictures sit where the sender put them, and **Print / PDF** builds the same textured letterhead and stamp the web panel does. |
| 🔄 **Swipe between accounts** | Like Gmail: swipe up or down on your picture at the top of the inbox to hop to the next or previous mailbox. A tap still opens the full account list. |
| ✅ **Only what really happened** | Delete, move, star, mark read, add: the app waits for your panel to confirm before it shows the change. Until then the row stays put, dimmed with a soft shimmer, and if the panel refuses, you see why. |
| ✍️ **Compose with progress** | From any of your addresses, attachments with a live upload ring you can minimize, and drafts kept on your phone only, one tap away from the pencil at the top. |

## 🔔 Alerts that arrive the moment mail does
| | |
|---|---|
| ⚡ **Instant alerts, on by default** | A quiet watcher checks your panel every 20 seconds, and a heartbeat revives it whenever Android kills it — with the app closed, in the background, or the screen off — and rings for each new letter: sender's face, subject in bold, preview, **Open** and **Mark read** buttons. |
| 🩺 **Alert health report** | Turning alerts on opens a live checklist of every link — permission, channel, watcher, battery, session, last check — each fixable in one tap. |
| 🔒 **Private when locked** | With auto-lock on, the lock screen only ever says *“You have 3 new messages”*. Who sent what is shown only after you unlock. |
| 🧠 **Never twice, never lost** | Each letter rings exactly once, by its id. Nothing the app sees in the foreground can swallow an alert meant for the background. |
| 🪟 **Inside the app** | Already in Cmail but somewhere else? A glass card drops from the top: tap to open, flick up to dismiss. |

## 🔐 Lock, 2FA and the vault
| | |
|---|---|
| 🛡️ **Account 2FA** | Scan the QR or open it straight in your authenticator, type six digits — it switches on by itself. Sign-in then asks for the code with a shield that counts the 30 seconds. |
| ⏱️ **Auto-lock that really locks** | Immediately, after 1, 5 or 15 minutes in the background — Android itself tells the app when you leave and come back, so the lock never misses. Unlock with your 2FA code or password. |
| 🔑 **The 2FA vault** | Live codes with countdown rings and the same 77 brand marks as the web panel, account by account — and a home-screen widget. |

## 🎵 Media, done properly
| | |
|---|---|
| 🎧 **A Samsung-Music-style player** | Big rounded album card (the file's own ID3 cover when it has one), colours drawn from the art, a wave seek bar, shuffle, repeat-one, speed, ±10 s, a swipeable queue, a mini player with a progress ring, and lock-screen controls. |
| 🎬 **Video theatre** | Double-tap a side to skip (10, 20, 30 s…), hold for 2×, drag to scrub, picture-in-picture and landscape full screen. |
| 🖼️ **Photos** | Pinch around your fingers, double-tap to zoom, pull down to close, rotate, a thumbnail strip, and a soft glow taken from the picture itself. |

## 👥 Mailboxes and guests
| | |
|---|---|
| 📮 **Mailboxes page** | A hero with your totals, search, Permanent / Temporary filters, and one colourful card per address: unread, last mail, time left, and one-tap actions. Tap any address in the switcher and its menu slides up from the bottom. |
| 🤝 **Guest login** | The **Shared access** door on the login card: the admin's welcome note, a live Dynamic Island with time left and permissions, the blue winter room when a share is suspended, and per-mailbox permissions enforced to the letter. |
| 🔑 **Forgot password** | Exactly like the web panel: a one-off password and its PBKDF2 hash made on your phone, with the ready SQL for your D1 console. |

## 🎨 Make it yours
| | |
|---|---|
| ☀️🌙 **Day, night or automatic** | A day mode rebuilt from scratch so every label, chip and sheet reads in sunlight, and a sun-to-moon switch with clouds and stars. |
| 🌈 **Six accents** | Emerald, turquoise, blue, violet, rose, amber — the whole app follows. |
| 🍃 **Lite mode** | Weak phones are detected automatically (memory, cores, Android version, and the first second of real frames) and get the same app without live blur, drifting light or page sweeps. Smooth on any phone; switch it yourself in Appearance. |
| 🌐 **Three languages** | Persian (right to left, Persian digits), English, and Simplified Chinese (简体中文), everywhere: screens, alerts and widgets. |
| 🍎 **An About page you can touch** | Apple-style glass over soft orbs of colour that lean toward your finger as you drag. **Project updates** lists every release of the app and of the panel straight from GitHub, tells you if you are behind, and links to the download. |

## 🧭 Under the glass
```
 ┌──────────────── Android (Kotlin) ────────────────┐
 │  MainActivity · WebView + WebViewAssetLoader     │
 │  InstantWatch (20 s) · Heartbeat · MailCheck     │
 │  Notifier · Widgets · Downloads · Print          │
 └───────────────▲───────────────────┬──────────────┘
                 │ window.Native     │ same-origin /api
 ┌───────────────┴───────────────────▼──────────────┐
 │  Glass shell: React 19 · Vite · Tailwind 4       │
 │  GSAP · liquid-glass components · lite mode      │
 └──────────────────────────┬───────────────────────┘
                            │  HTTPS
          your Cmail Worker (≥ 3.3.0) + D1, on Cloudflare
```

| Folder | What lives there |
|---|---|
| [`android/`](android) | The Kotlin app: WebView host, alerts, widgets, lock, downloads |
| [`shell/`](shell) | The glass interface in React, built into `android/app/src/main/assets/shell` |
| [`docs/`](docs) | Guides, changelog, release notes and artwork |
| [`.github/workflows/`](.github/workflows) | The build that turns every push into a signed APK |

## 📚 Documentation

| | English | فارسی |
|---|---|---|
| 📖 **User guide**: install, connect, every screen, alerts, lock, troubleshooting | [USAGE.md](docs/USAGE.md) | [USAGE.fa.md](docs/USAGE.fa.md) |
| 🛠️ **Build & release**: local build, GitHub Actions, signing, versioning | [BUILD.md](docs/BUILD.md) | [BUILD.fa.md](docs/BUILD.fa.md) |
| 📝 **Changelog** | [CHANGELOG.md](docs/CHANGELOG.md) | [CHANGELOG.fa.md](docs/CHANGELOG.fa.md) |
| 🔐 **Security policy** | [SECURITY.md](SECURITY.md) | |
| 🤝 **Contributing** | [CONTRIBUTING.md](CONTRIBUTING.md) | |

## 📋 Requirements
- Android **7.0** or newer (Android 13+ asks for the notification permission on first use).
- A [Cmail](https://github.com/Erfan-8910/Cmail) panel, **version 3.3.0 or newer**, on your own Cloudflare account.
- About 15 MB of free space.

## 🛠️ Build it yourself
```bash
# 1) the glass shell → android/app/src/main/assets/shell
cd shell && npm ci && npx vite build && cd ..

# 2) the APK
cd android && ./gradlew assembleRelease
```
Or just push. **GitHub Actions** builds the shell and the APK, writes a summary with the size and SHA-256, keeps the APK as an artifact, and publishes a release for every `v*` tag. The whole story, including signing secrets, is in [BUILD.md](docs/BUILD.md).

## ❓ Quick answers

<details>
<summary><b>Does my mail go through any server besides mine?</b></summary>

No. The app opens your panel's own address and calls its `/api` directly. There is no Cmail cloud, no analytics, no push relay.
</details>

<details>
<summary><b>Alerts arrive late on my Xiaomi / Huawei / Oppo phone.</b></summary>

Those phones are aggressive about killing background apps. Open **Settings → Alerts → Alert health** in Cmail and fix anything that isn't green, then allow **Autostart** for Cmail in your phone's own settings. The [guide](docs/USAGE.md#-alerts) has the exact steps.
</details>

<details>
<summary><b>The app says my panel is too old.</b></summary>

Your panel is below 3.3.0. Update it from the [Cmail releases](https://github.com/Erfan-8910/Cmail/releases/latest), then tap **Retry** in the app. Your mail and settings stay where they are.
</details>

<details>
<summary><b>How will updates work?</b></summary>

1.0.8 is the first release. Every future version will be signed with the same key, so it installs right over this one and keeps your sign-in and settings.
</details>

## ⚠️ Disclaimer

**The project takes no responsibility for installing this app from any source other than the official repository.**

The only official builds are the ones on the [Releases](../../releases/latest) page of [Erfan-8910/Cmail-App](https://github.com/Erfan-8910/Cmail-App). Copies from other websites, app stores, channels or groups may be modified, outdated or malicious. Before installing, compare the APK's SHA-256 with the `.sha256` file attached to the same release:

```bash
sha256sum Cmail_1.0.8.apk   # must match Cmail_1.0.8.apk.sha256
```

## 📜 License
[GPL-3.0](LICENSE). The same freedom as the panel it belongs to: use it, study it, change it, share it, and keep it open when you do.

<div align="center">

Made with care by [Erfan](https://github.com/Erfan-8910) · If Cmail saves you a monthly bill, a ⭐ is a lovely way to say thanks.

</div>
