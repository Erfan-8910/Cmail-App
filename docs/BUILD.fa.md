<div align="center" dir="rtl">

# ساخت و انتشار Cmail برای اندروید

**APK چطور ساخته می‌شود، روی سیستم خودت یا روی گیت‌هاب.**

[English](BUILD.md) · [راهنمای استفاده](USAGE.fa.md) · [بازگشت به README](../README.fa.md)

</div>

---

<div dir="rtl">

## 🧱 چه چیزی ساخته می‌شود

برنامه دو نیمه دارد:

| بخش | پوشه | فناوری | خروجی |
|---|---|---|---|
| پوسته‌ی شیشه‌ای (کل رابط) | `shell/` | React 19، Vite، Tailwind 4، GSAP | `android/app/src/main/assets/shell/` |
| میزبان اندروید | `android/` | Kotlin، WebView، WorkManager، AlarmManager | `Cmail_<نسخه>.apk` |

اول پوسته ساخته می‌شود و در assets برنامه قرار می‌گیرد؛ بعد Gradle آن را با بخش کاتلین بسته‌بندی می‌کند.

## 💻 ساخت روی سیستم خودت

**لازم داری:** Node 22، JDK 21 و Android SDK (پلتفرم ۳۷ و build-tools؛ Android Studio هر دو را نصب می‌کند).

</div>

```bash
git clone https://github.com/Erfan-8910/Cmail-App.git
cd Cmail-App

# ۱) پوسته
cd shell
npm ci
npx vite build          # خروجی در ../android/app/src/main/assets/shell
cd ..

# ۲) APK
cd android
./gradlew assembleRelease
```

<div dir="rtl">

فایل APK در `android/app/build/outputs/apk/release/` ساخته می‌شود.

**امضا با کلید خودت:**

</div>

```bash
./gradlew assembleRelease \
  -Pandroid.injected.signing.store.file=/path/to/your.jks \
  -Pandroid.injected.signing.store.password=*** \
  -Pandroid.injected.signing.key.alias=*** \
  -Pandroid.injected.signing.key.password=***
```

<div dir="rtl">

کلید نداری؟ بساز:

</div>

```bash
keytool -genkeypair -v -keystore cmail.jks -alias cmail -keyalg RSA -keysize 4096 -validity 10000
```

<div dir="rtl">

این فایل و رمزهایش را جای امن نگه دار. اندروید فقط به‌روزرسانی‌ای را قبول می‌کند که با همان کلید برنامه‌ی نصب‌شده امضا شده باشد.

**فقط روی رابط کار می‌کنی؟** با `cd shell && npx vite` یک سرور زنده در مرورگر داری. پل `window.Native` آن‌جا شبیه‌سازی شده، پس قابلیت‌های بومی (اعلان، ویجت، دانلود) کاری نمی‌کنند.

## 🤖 ساخت روی GitHub Actions

فایل [`.github/workflows/build.yml`](../.github/workflows/build.yml) با هر push به `main`، هر pull request، هر تگ `v*` و اجرای دستی از تب Actions راه می‌افتد.

کاری که می‌کند:
۱. `versionName` و `versionCode` را از `android/app/build.gradle.kts` می‌خواند.
۲. پوسته را با Node 22 می‌سازد.
۳. JDK 21 و Android SDK را با کش Gradle آماده می‌کند.
۴. اگر Secrets امضا تنظیم شده باشد **APK ریلیز امضاشده با کلید خودت** می‌سازد، وگرنه یک APK با کلید دیباگ و یک هشدار.
۵. یک جدول خلاصه می‌نویسد: نام فایل، نسخه، حجم، امضا، SHA-256 و کامیت.
۶. APK و فایل `.sha256` را به‌عنوان artifact نگه می‌دارد (۳۰ روز).
۷. روی تگ `v*`، یا اجرای دستی با تیک **release**، یک ریلیز گیت‌هاب با یادداشت‌های [`docs/RELEASE.md`](RELEASE.md) منتشر می‌کند.

### Secrets امضا

مخزن ← Settings ← Secrets and variables ← Actions ← **New repository secret**:

| Secret | مقدار |
|---|---|
| `KEYSTORE_BASE64` | فایل `.jks` به‌صورت base64: `base64 -w0 cmail.jks` |
| `KEYSTORE_PASSWORD` | رمز keystore |
| `KEY_ALIAS` | نام مستعار کلید |
| `KEY_PASSWORD` | رمز کلید |

## 🏷️ نسخه‌گذاری و انتشار

نسخه‌ها به شکل `1.0.x` هستند. برای هر ریلیز:

۱. هر دو عدد را در `android/app/build.gradle.kts` بالا ببر. `versionCode` همیشه باید بیشتر شود، وگرنه اندروید به‌روزرسانی را رد می‌کند.
۲. `docs/CHANGELOG.md`، `docs/CHANGELOG.fa.md` و `docs/RELEASE.md` را به‌روز کن.
۳. اگر خواستی نسخه را در `docs/img/badge-version.svg` و تصاویر بالای README هم عوض کن.
۴. کامیت کن و تگ بزن: `git tag v1.0.8 && git push origin v1.0.8`. بقیه را Actions انجام می‌دهد.

## 🧩 حداقل نسخه‌ی پنل

برنامه پنل‌های قدیمی‌تر از یک نسخه‌ی مشخص را قبول نمی‌کند. این عدد در `shell/src/App.tsx` است:

</div>

```ts
export const MIN_PANEL = '3.3.0'
```

<div dir="rtl">

پنل نسخه‌اش را از `GET /api/setup/status` (فیلد `version`) اعلام می‌کند. بررسی در صفحه‌ی اتصال حین تایپ، دوباره با زدن **اتصال**، و هر بار باز شدن برنامه انجام می‌شود. اگر حداقل را بالا بردی، در یادداشت ریلیز بنویس، چون کسانی که پنل قدیمی دارند باید به‌روز کنند.

</div>
