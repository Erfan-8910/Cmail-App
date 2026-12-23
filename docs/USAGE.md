<div align="center">

<img src="img/splash.gif" width="180" alt="Cmail opening">

# Using Cmail for Android

**From the first install to the last setting. Everything the app does, and how to make it do it.**

[راهنمای فارسی](USAGE.fa.md) · [Build guide](BUILD.md) · [Back to README](../README.md)

</div>

---

### Contents
1. [Before you start](#-before-you-start)
2. [Install](#-install)
3. [First launch](#-first-launch)
4. [Connect your panel](#-connect-your-panel)
5. [Sign in](#-sign-in)
6. [The inbox](#-the-inbox)
7. [Reading a letter](#-reading-a-letter)
8. [Writing mail](#-writing-mail)
9. [Mailboxes and addresses](#-mailboxes-and-addresses)
10. [Alerts](#-alerts)
11. [Lock and 2FA](#-lock-and-2fa)
12. [The 2FA vault and widgets](#-the-2fa-vault-and-widgets)
13. [Photos, music and video](#-photos-music-and-video)
14. [Sharing with guests](#-sharing-with-guests)
15. [Appearance and lite mode](#-appearance-and-lite-mode)
16. [About and updates](#️-about-and-updates)
17. [Forgot your password](#-forgot-your-password)
18. [Troubleshooting](#-troubleshooting)

---

## 🧰 Before you start

You need two things:

- **An Android phone** on Android 7.0 or newer.
- **A Cmail panel at version 3.3.0 or newer.** The app is the phone side of [Cmail](https://github.com/Erfan-8910/Cmail); it has no server of its own. Your panel's version is shown in its footer and in its Settings. If it's older, [update it first](https://github.com/Erfan-8910/Cmail/releases/latest). It takes a minute and keeps all your mail.

> [!IMPORTANT]
> Panels below **3.3.0** are refused. They lack parts of the API the app depends on, and half-working is worse than a clear "please update".

## 📦 Install

1. Open the [latest release](../../../releases/latest) on your phone and tap **`Cmail_1.0.8.apk`**.
2. When the download finishes, open it. Android may say it can't install apps from this source: tap **Settings**, allow it for your browser or file manager, then go back.
3. Tap **Install**. If Play Protect asks, choose **Install anyway**. The app isn't on Play Store, so Android doesn't recognise it yet.

**Future updates:** 1.0.8 is the first release. Later versions are signed with the same key, so you'll install them right over this one and keep your sign-in, settings and cache.

> [!CAUTION]
> The project takes no responsibility for installing this app from any source other than the official repository. Only download the APK from this repository's Releases page.

**Want to check the file?** Every release has a `.sha256` next to the APK. Compare it with `sha256sum Cmail_1.0.8.apk` on a computer.

## ✨ First launch

1. **The opening.** The glass tile glides in, the C slides into place and the envelope settles inside it. It only plays in full on a cold start; reopening the app later shows a shorter version.
2. **Language.** Persian, English or Simplified Chinese (简体中文). You can switch any time in Settings.
3. **The intro.** Four short slides. Swipe or tap **Next**, or skip.

## 🔗 Connect your panel

Type your panel's address. Just the domain is enough, `https://` is added for you:

```
mail.example.com
cmail.yourname.workers.dev
```

While you type, the app checks the address and tells you what it found:

| You see | It means |
|---|---|
| ✅ **Cmail found · v3.3.3** | A compatible panel. Tap **Connect**. |
| ⛔ **This panel runs v3.2.1…** | It's Cmail, but older than 3.3.0. Update the panel, then try again. |
| ⛔ **That address answered, but it is not Cmail** | A real website, just not a Cmail panel. Check for a typo. |
| ⛔ **No such address** | The domain doesn't exist or has no DNS yet. |
| ⛔ **No answer** | The phone is offline, or the panel is down. |
| ⛔ **Invalid certificate** | The domain's HTTPS is broken. Fix it in Cloudflare. |

**No panel yet?** Switch to **I need one**. The app shows the whole Cloudflare setup step by step: the free account, deploying the Worker, creating the D1 database and turning on Email Routing. When you're done, come back and type the new address.

> [!NOTE]
> The version check runs again every time the app opens. If you later downgrade the panel, or point the app at a different one, you'll see an **Update your panel** screen with three buttons: **Get the update**, **Retry** and **Change address**.

## 🔑 Sign in

- **Admin.** Your panel username and password. If 2FA is on, a second screen asks for the six-digit code, with a ring that counts down the 30 seconds.
- **Guest.** Tap **Shared access** on the login card and enter the credential the admin gave you. You'll see only the mailboxes and actions they allowed.
- **First time on a fresh panel?** If the panel has no tables or admin yet, the app runs the setup for you: it builds the database, creates the admin account and asks for your first domain.

## 📥 The inbox

- **Search** floats at the top. It searches senders, subjects, previews and your own notes.
- **The account circle** at the top right switches mailboxes. Tap it for the full list, or **swipe up or down on it** to jump straight to the next or previous mailbox, like Gmail. A small badge on it counts new mail in your *other* mailboxes.
- **Nothing is faked.** When you delete, move, star or mark a letter, the row stays where it is, dimmed with a soft shimmer, until your panel confirms. Only then it changes or folds away. If the panel says no, you see the reason and nothing moves.
- **Filter chips:** Unread, Starred, Attachments, Sent, Noted.
- **Gestures:** pull down to refresh. Swipe left to delete, swipe right to mark read (both can be changed in Settings → Mail). Long-press a row for the full menu.
- **Compose** sits bottom right and shrinks to a circle while you scroll.
- The list is kept on the phone, so it appears instantly on launch and then quietly syncs. A letter deleted from the web panel fades out where it stood.

## 📄 Reading a letter

- HTML mail renders safely in a sandboxed frame, at full height. Pictures embedded in the mail appear where the sender put them.
- Top bar: back, older/newer, star, note, print, delete.
- **Note** adds a coloured private note under the letter. Only you see it, and search finds it.
- **Print / PDF** builds the same textured letterhead and stamp as the web panel. Choose *Save as PDF* in Android's print dialog.
- Attachments open in the built-in viewer (photos, music, video) or download to your **Downloads** folder.

## ✍️ Writing mail

1. Tap **Compose**.
2. **From:** pick any of your addresses that is allowed to send.
3. Add recipients, subject and text. Attach files with the paperclip; each one shows its own upload ring.
4. Tap **Send**. While it uploads, the card shows the percentage beside the word *Uploading*. Tap **–** to minimize it: a small pill stays above the tab bar with the live percentage, and you can keep reading mail. Tap the pill to open the card again.

**Drafts.** Drafts are kept on your phone only, never on the server. Tap the floppy-disk icon to save one, or simply leave the composer: what you wrote is kept. The pencil at the top of the inbox (with a small count) opens your drafts; tap one to keep writing, or the bin to delete it. A send that fails leaves its draft in place.

> Sending must be set up on the panel (Settings → Sending). If it isn't, the app tells you before you start writing.

## 📮 Mailboxes and addresses

Open the menu and tap **Mailboxes**.

- A summary at the top: how many addresses, unread and expiring.
- Filter by **Permanent** or **Temporary**, or search.
- Each card shows unread count, the last letter, and for temporary ones the time left.
- **New address:** pick a domain, type a name or roll the dice, choose temporary (1 hour to 30 days, extendable) or permanent.
- Tap any address in the account circle and its menu slides up: copy, rename, extend, empty, delete.

## 🔔 Alerts

Alerts work with the app closed. The app never asks for anything on launch; it asks only when you switch alerts on.

**Turning them on:**
1. Settings → Alerts → switch **Alerts** on. Android 13+ asks for notification permission. Allow it.
2. The app then asks to run without battery limits. Allow it. Without this, Android delays alerts on a sleeping phone.
3. The **Alert health** sheet opens with a checklist. Everything should be green.

**With the app open,** new mail slides into the list by itself (only the new letters appear, nothing else moves) and a small island drops from the top of the screen with the sender and subject. Tap it to open the letter, or flick it up.

**Alert health** (Settings → Alerts → Alert health) checks:

| Line | Fix if it's not green |
|---|---|
| Permission | Tap to open Android's notification settings for Cmail |
| "New mail" channel | Make sure the channel isn't muted |
| Instant watcher | Tap to restart it |
| Battery | Tap to allow unrestricted background use |
| Session | Sign in again |
| Last check | Tap **Check now**; it should answer in a few seconds |

There's also a **Send test alert** button.

**Xiaomi, Redmi, POCO, Huawei, Honor, Oppo, Vivo, Realme:** these phones close background apps more aggressively than stock Android. In addition to the above:
- Phone Settings → Apps → Cmail → **Autostart**: on.
- Phone Settings → Apps → Cmail → Battery saver: **No restrictions**.
- In the recent apps screen, pull Cmail down (or tap its lock icon) so it's pinned.

**Privacy on the lock screen:** with auto-lock on, the lock screen only says *"You have 3 new messages"*. Sender and subject appear after you unlock.

**How fast?** In the foreground, almost immediately. With the app closed, the watcher checks about every 20 seconds, and a heartbeat brings it back within a few minutes if Android kills it. In deep sleep (Doze), Android itself may stretch that to around 10 minutes.

## 🔐 Lock and 2FA

**Turn on 2FA for your account:** Settings → Security → Two-step sign-in. Scan the QR (or tap to open it in your authenticator app), type the six digits, and it switches on.

**Auto-lock:** Settings → Security → Auto-lock. Choose immediately, 1, 5 or 15 minutes in the background. Unlock with your 2FA code or your password. The lock lives on the phone, so alerts keep coming while it's locked (privately: only the count).

## 🔢 The 2FA vault and widgets

- The vault (menu → 2FA) holds TOTP codes for each mailbox, with live countdown rings and brand logos.
- Tap a code to copy it.
- **Widgets:** long-press your home screen → Widgets → Cmail, and drag one onto the screen. There is a mail widget for new letters and a 2FA widget with live codes.

## 🎵 Photos, music and video

- **Photos:** pinch to zoom around your fingers, double-tap to zoom, pull down to close, rotate, swipe through the strip.
- **Music:** big album art (from the file itself when it has one), colours taken from the art, wave seek bar, shuffle, repeat, speed, ±10 seconds, a queue, a mini player, and lock-screen controls.
- **Video:** double-tap left or right to skip, hold for 2× speed, drag to scrub, picture-in-picture, landscape full screen.

## 🤝 Sharing with guests

Admins can share mailboxes from Settings → Shared access: choose mailboxes, set permissions (read, star, archive, delete, send, notes), an expiry, a device limit and a welcome note. Guests sign in through **Shared access** and see a small island at the top with their time left. If you suspend a share, the guest's screen turns into a snowy winter room right away.

## 🎨 Appearance and lite mode

- **Theme:** day, night or automatic, with the sun-and-moon switch.
- **Accent colour:** emerald, turquoise, blue, violet, rose or amber.
- **Lite mode:** turns off live blur, moving light and page sweeps. The app turns it on by itself on slower phones; you can switch it either way in Appearance.
- **Language:** Persian, English or Simplified Chinese, any time.

## ℹ️ About and updates

Open **About** from the menu. **Project updates** reads the releases of both the app and the panel straight from GitHub: switch between the two tabs, see what each version brought, whether yours is behind, and tap **Get it** to open the download. The **Disclaimer** card is there too, with a button to the official repository.

## 🗝️ Forgot your password

On the login screen tap **Forgot password**. The app makes a new one-off password and its hash on your phone, and gives you a ready SQL line. Paste it into your D1 console in Cloudflare (Workers & Pages → D1 → your database → Console), run it, and sign in with the new password. Nothing leaves your phone.

## 🩹 Troubleshooting

| Problem | Try this |
|---|---|
| **"Your panel needs an update"** | The panel is below 3.3.0. Update it from the [Cmail releases](https://github.com/Erfan-8910/Cmail/releases/latest), then tap **Retry**. |
| **"The panel is unreachable"** | Check your internet. Open the panel address in a browser; if it doesn't load there either, the problem is on the Cloudflare side. |
| **No alerts with the app closed** | Open Alert health and fix every red line. On Xiaomi/Huawei-type phones, turn on Autostart. |
| **Alerts come twice** | They shouldn't: each letter rings once by its ID. Clear the app's notifications and send a test alert. If it persists, open an issue. |
| **The app feels slow** | Turn on lite mode in Appearance. |
| **"Can't install, package conflicts"** | An APK signed with a different key is already installed. Uninstall it first (this clears its local data, not your mail). |
| **Wrong panel** | Use **Change address** on the unreachable/update screen, or sign out and connect to the new address. |
| **Something else** | [Open an issue](../../../issues/new/choose) with your phone model, Android version, app version and panel version. |

---

<div align="center">

[Back to README](../README.md) · [Changelog](CHANGELOG.md) · [فارسی](USAGE.fa.md)

</div>
