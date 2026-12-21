# Security policy

Cmail for Android is a thin, private client: it talks only to the Cmail panel you point it at, over HTTPS, and keeps no copy of your mail on any server of ours. There is no ours.

## Supported versions

| App | Panel | Supported |
|---|---|---|
| 1.0.8 (latest) | Cmail 3.3.0+ | ✅ |

## Reporting a problem

Found something that could expose someone's mail, session or 2FA secrets? Please **don't open a public issue**. Use GitHub's private reporting instead: **Security → Report a vulnerability** on this repository.

Include what you found, how to reproduce it, the app and panel versions, and your phone and Android version. You'll get a reply within a few days, and credit in the changelog if you'd like it.

## What the app does to keep you safe
- **Your panel, over HTTPS, and nothing else.** The panel address can only be saved as `https://`; cleartext traffic is switched off for the whole app, and mixed content is never allowed.
- **The session cookie stays home.** It's sent only to your own panel, only over HTTPS, and background requests never follow a redirect with it. Downloads from links inside a letter go without it.
- **Letters can't run code.** HTML mail is sanitized, wrapped in a strict Content-Security-Policy and shown in a sandboxed frame with scripts disabled, so a letter can never reach the app's native bridge.
- **Links are filtered.** Only ordinary links (web, mail, phone, maps, store) leave the app; `file:`, `content:`, `intent:` and `javascript:` are refused. Pop-ups may only show your panel.
- **No file or content access** from any web view, and no third-party cookies.
- **Nothing is backed up.** Android cloud backup and device-to-device transfer are off, so the session, cache and 2FA data never leave the phone.
- **Quiet in release builds.** Web-view debugging and console logging exist only in debug builds.
- **Private alerts.** With auto-lock on, notifications on the lock screen never show sender or subject.
- **Offline password reset.** The forgot-password tool generates the password and hash on your phone; nothing is sent anywhere.
- **Signed releases.** Every APK is signed with one key and published with a SHA-256 checksum. In CI the key lives only in encrypted repository secrets, is written with private permissions for the build and deleted right after; the workflow runs read-only except when publishing a release.
- **Dependencies watched.** Dependabot checks npm, Gradle and Actions every week.
