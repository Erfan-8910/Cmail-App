# Security policy

Cmail for Android is a thin, private client: it talks only to the Cmail panel you point it at, over HTTPS, and keeps no copy of your mail on any server of ours. There is no ours.

## Supported versions

| App | Panel | Supported |
|---|---|---|
| 1.0.8 (latest) | Cmail 3.3.0+ | ✅ |
| Older builds | any | ❌ please update |

## Reporting a problem

Found something that could expose someone's mail, session or 2FA secrets? Please **don't open a public issue**. Use GitHub's private reporting instead: **Security → Report a vulnerability** on this repository.

Include what you found, how to reproduce it, the app and panel versions, and your phone and Android version. You'll get a reply within a few days, and credit in the changelog if you'd like it.

## What the app does to keep you safe
- Talks only to your panel's own origin; HTML mail renders in a sandboxed frame.
- Session cookies live in the app's private WebView storage.
- With auto-lock on, notifications on the lock screen never show sender or subject.
- The forgot-password tool generates the password and hash on your phone; nothing is sent anywhere.
- Releases are signed with one key and published with SHA-256 checksums.
