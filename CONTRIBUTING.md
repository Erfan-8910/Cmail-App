# Contributing to Cmail for Android

Thanks for wanting to make Cmail better. A few things that make life easy for everyone:

## Before you start
- For anything bigger than a small fix, open an issue first so we can agree on the shape of it.
- The app must keep working with **Cmail panel 3.3.0+**. If your change needs a newer panel API, say so and raise `MIN_PANEL` in `shell/src/App.tsx` in the same PR.

## Setting up
See [docs/BUILD.md](docs/BUILD.md). In short: `cd shell && npm ci && npx vite` for the interface, `cd android && ./gradlew assembleDebug` for the app.

## Style
- Every visible string comes in both Persian and English (`T('فارسی', 'English')` or the i18n table). Write them the way a person would say them.
- Keep weak phones in mind: anything heavy (blur, big animations) needs to respect lite mode.
- Kotlin: official code style. TypeScript: match the file you're editing.

## Pull requests
- One topic per PR, with a short description and a screenshot or screen recording for anything visual.
- Bump `versionCode` and `versionName` only when preparing a release.
- The Actions build must pass.

By contributing you agree your work is released under the [GPL-3.0](LICENSE).
