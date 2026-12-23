<div align="center">

<img src="docs/img/hero-v2-zh.svg" width="100%" alt="Cmail for Android：属于你自己的玻璃邮箱，运行在你自己的 Cloudflare 上，装进你的口袋">

<br>

<img src="docs/img/splash.gif" width="230" alt="3D 开场动画：方块、字母 C 与信封依次落定，组成标志">

# Cmail for Android

[![Version](docs/img/badge-version.svg)](../../releases/latest)
[![Android](docs/img/badge-android.svg)](#-系统要求)
[![Panel](docs/img/badge-panel.svg)](https://github.com/Erfan-8910/Cmail/releases/latest)
[![UI](docs/img/badge-ui.svg)](#-玻璃之下)
[![License](docs/img/badge-license.svg)](LICENSE)
[![Build](https://github.com/Erfan-8910/Cmail-App/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/Erfan-8910/Cmail-App/actions/workflows/build.yml)

> [!NOTE]
> **1.0.8 是首个公开版本。** 欢迎加入。

**你的 Cmail 面板，为拇指重新打造。** Gmail 般沉静的布局，Cmail 的液态玻璃质感，邮件一到即刻提醒，你与自己的 Cloudflare 之间再无任何中间人。

<a href="../../releases/latest"><img src="https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD-APK%201.0.8-2fbf71?style=for-the-badge&logo=android&logoColor=white" alt="下载 APK"></a>
&nbsp;
<a href="docs/USAGE.md"><img src="https://img.shields.io/badge/%E9%98%85%E8%AF%BB-%E4%BD%BF%E7%94%A8%E6%8C%87%E5%8D%97-0b1712?style=for-the-badge&logo=bookstack&logoColor=white" alt="阅读使用指南"></a>

> [!CAUTION]
> **请仅从本仓库安装。** 官方 APK 只发布在本仓库的 [Releases](../../releases/latest) 页面。详见[免责声明](#️-免责声明)。

[快速开始](#-快速开始) · [使用指南](docs/USAGE.md) · [构建](docs/BUILD.md) · [更新日志](docs/CHANGELOG.md) · [面板](https://github.com/Erfan-8910/Cmail) · [English](README.md) · [فارسی](README.fa.md)

</div>

---

## 这是什么？

[Cmail](https://github.com/Erfan-8910/Cmail) 源于一个简单的问题：**为什么要为邮箱交租？** 它是一套完整的邮件系统，就运行在你已有的 Cloudflare 账户里。一个 Worker，一个 D1 数据库，无需维护任何服务器。

**Cmail for Android 把这套系统装进了你的口袋。** 只需输入一次面板地址，一切尽在眼前：每个邮箱、文件夹、笔记、2FA 验证码，以及你共享过的每位访客。它只与**你自己的**面板通信，别无其他。没有任何中间服务器能看到哪怕一封信。

<div align="center">

| **夜间** | **日间** | **阅读信件** | **音乐** |
|---|---|---|---|
| <img src="docs/img/zh/inbox-dark.png" width="200" alt="夜间的收件箱"> | <img src="docs/img/zh/inbox-light.png" width="200" alt="日间的收件箱"> | <img src="docs/img/zh/reader.png" width="200" alt="阅读一封信"> | <img src="docs/img/zh/player.png" width="200" alt="音乐播放器"> |

</div>

## 🚀 快速开始

| 步骤 | 操作 |
|:---:|---|
| **1** | 确认你的面板运行的是 **Cmail 3.3.0 或更高版本**。不确定？打开面板，版本号就在页脚和"设置"里。[在此更新。](https://github.com/Erfan-8910/Cmail/releases/latest) |
| **2** | 下载 [`Cmail_1.0.8.apk`](../../releases/latest) 并在手机上打开。如果 Android 提示，请允许从此来源安装。 |
| **3** | 选择语言，滑过简短的介绍页，然后输入面板地址，例如 `mail.example.com` 或 `cmail.you.workers.dev`。出现绿色对勾，说明应用找到了兼容的 Cmail。 |
| **4** | 以管理员身份登录；如果有人给了你访客账号，就点 **共享访问**。应用提示时开启提醒。大功告成。 |

> [!TIP]
> 还没有面板？在连接页面点 **我需要一个**。应用会一步步带你在免费的 Cloudflare 账户上部署 Cmail。

## 🧩 兼容性

| Cmail 面板 | 应用 1.0.8 |
|---|---|
| **3.3.0** 及更高版本 | ✅ 完全支持 |
| 3.2.x 及更早版本 | ⛔ 拒绝连接，并提供跳转到最新面板版本的按钮 |
| 不是 Cmail 的地址 | ⛔ "该地址有响应，但它不是 Cmail" |

检查会进行两次：一次在你输入地址时，另一次在每次打开应用时。更新面板后点 **重试** 即可，无需重新安装任何东西。

## 📬 邮件，正如你的拇指所期待
| | |
|---|---|
| 📥 **Gmail 风格的收件箱** | 悬浮搜索栏；顶部的账户头像带实时角标，提示**你其他邮箱**中的新邮件；筛选标签（未读 · 已加星标 · 附件 · 已发送 · 有笔记）；按日期分组；"撰写"按钮在滚动时收缩成圆形。 |
| 👤 **真实头像** | 只要有，每位发件人都会显示真实头像：他们的 Gravatar、公司经签名的 BIMI 标志，或网站图标，像 Gmail 一样铺满整个圆圈。没有头像？就用 18 种不同颜色之一的简洁字母头像，同一个人在任何地方颜色都一致，通知里也不例外。 |
| 👆 **滑动即处理** | 左滑删除，右滑标为已读（两者均可自定义），长按打开完整菜单，下拉刷新。 |
| 📄 **一封信就是一页纸** | HTML 邮件经过净化，在沙盒框架中渲染并自动撑满全高；`cid:` 图片出现在发件人放置的位置；**打印 / PDF** 会生成与网页面板相同的纹理信头和邮戳。 |
| 🔄 **滑动切换账户** | 和 Gmail 一样：在收件箱顶部的头像上上下滑动，即可跳到下一个或上一个邮箱。轻点仍会打开完整的账户列表。 |
| ✅ **只显示真正发生的事** | 删除、移动、加星标、标为已读、添加：应用会等面板确认后才显示变化。在此之前，该行保持原位，变暗并带有柔和的微光；如果面板拒绝，你会看到原因。 |
| ✍️ **带进度的撰写** | 可从你的任意地址发信，附件带可最小化的实时上传进度，草稿仅保存在本机，点顶部的铅笔即可找到。 |

## 🔔 邮件一到，提醒即至
| | |
|---|---|
| ⚡ **即时提醒，默认开启** | 一个安静的守护程序每 20 秒检查一次面板；每当 Android 将其终止，心跳机制都会让它复活。无论应用已关闭、在后台还是熄屏，每封新信都会响铃提醒：发件人头像、加粗的主题、预览，以及 **打开** 和 **标为已读** 按钮。 |
| 🩺 **提醒健康报告** | 开启提醒时会打开一份实时检查清单，涵盖每个环节：权限、通知渠道、守护程序、电池、会话、上次检查，每一项都能一键修复。 |
| 🔒 **锁定时保护隐私** | 开启自动锁定后，锁屏上只会显示*"你有 3 封新邮件"*。谁发了什么，只有解锁后才能看到。 |
| 🧠 **绝不重复，绝不遗漏** | 每封信按其 ID 只提醒一次。应用在前台看到的任何内容，都不会吞掉本应在后台发出的提醒。 |
| 🪟 **应用内提醒** | 已经在 Cmail 里，但在别的页面？一张玻璃卡片会从顶部落下：轻点打开，上滑关闭。 |

## 🔐 锁定、2FA 与保险库
| | |
|---|---|
| 🛡️ **账户 2FA** | 扫描二维码或直接在身份验证器中打开，输入六位数字，即自动启用。此后登录时会要求输入验证码，并有一枚盾牌为你倒数 30 秒。 |
| ⏱️ **真正有效的自动锁定** | 可选择立即锁定，或在后台 1、5、15 分钟后锁定。由 Android 系统本身告知应用你何时离开、何时返回，因此锁定从不失手。用 2FA 验证码或密码解锁。 |
| 🔑 **2FA 保险库** | 按账户显示实时验证码，带倒计时圆环，以及与网页面板相同的 77 个品牌标志，还有一个主屏幕小组件。 |

## 🎵 媒体，做到位
| | |
|---|---|
| 🎧 **Samsung Music 风格的播放器** | 大号圆角专辑卡片（文件自带 ID3 封面时使用该封面），取自封面的配色，波形进度条，随机播放、单曲循环、倍速、±10 秒，可滑动的播放队列，带进度环的迷你播放器，以及锁屏控制。 |
| 🎬 **视频影院** | 双击左右两侧快进或快退（10、20、30 秒……），长按 2 倍速播放，拖动定位，支持画中画和横屏全屏。 |
| 🖼️ **照片** | 以手指为中心双指缩放，双击放大，下拉关闭，旋转，缩略图条，以及取自图片本身的柔和光晕。 |

## 👥 邮箱与访客
| | |
|---|---|
| 📮 **邮箱页面** | 顶部汇总你的统计数据，提供搜索、永久 / 临时筛选，每个地址一张多彩卡片：未读数、最新邮件、剩余时间，以及一键操作。在切换器中点任意地址，它的菜单就会从底部滑出。 |
| 🤝 **访客登录** | 登录卡片上的 **共享访问** 入口：管理员的欢迎语、显示剩余时间和权限的实时灵动岛、共享被暂停时的蓝色冬日房间，以及逐字执行的按邮箱权限。 |
| 🔑 **忘记密码** | 与网页面板完全一致：在你的手机上生成一次性密码及其 PBKDF2 哈希，并附上可直接用于 D1 控制台的 SQL。 |

## 🎨 打造专属于你的样子
| | |
|---|---|
| ☀️🌙 **日间、夜间或自动** | 日间模式从零重建，确保每个标签、标签按钮和面板在阳光下都清晰可读；还有一个带云朵和星星的日月切换开关。 |
| 🌈 **六种强调色** | 翡翠绿、松石绿、蓝、紫罗兰、玫瑰、琥珀，整个应用随之变化。 |
| 🍃 **精简模式** | 自动识别性能较弱的手机（内存、核心数、Android 版本，以及第一秒的实际帧率），提供同样的应用，只是去掉实时模糊、流动光效和页面扫光。任何手机都流畅；也可以在"外观"中手动切换。 |
| 🌐 **三种语言** | 波斯语（从右到左，波斯数字）、英语和简体中文，覆盖所有地方：界面、提醒和小组件。 |
| 🍎 **可以触摸的"关于"页面** | Apple 风格的玻璃悬浮于柔和的彩色光球之上，光球会随你拖动的手指倾斜。**项目更新** 直接从 GitHub 列出应用和面板的每一个版本，告诉你是否落后，并附上下载链接。 |

## 🧭 玻璃之下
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

| 文件夹 | 内容 |
|---|---|
| [`android/`](android) | Kotlin 应用：WebView 宿主、提醒、小组件、锁定、下载 |
| [`shell/`](shell) | 用 React 编写的玻璃界面，构建输出到 `android/app/src/main/assets/shell` |
| [`docs/`](docs) | 指南、更新日志、发布说明和美术资源 |
| [`.github/workflows/`](.github/workflows) | 将每次推送构建为已签名 APK 的流水线 |

## 📚 文档

| | English | فارسی |
|---|---|---|
| 📖 **使用指南**：安装、连接、每个界面、提醒、锁定、故障排查 | [USAGE.md](docs/USAGE.md) | [USAGE.fa.md](docs/USAGE.fa.md) |
| 🛠️ **构建与发布**：本地构建、GitHub Actions、签名、版本管理 | [BUILD.md](docs/BUILD.md) | [BUILD.fa.md](docs/BUILD.fa.md) |
| 📝 **更新日志** | [CHANGELOG.md](docs/CHANGELOG.md) | [CHANGELOG.fa.md](docs/CHANGELOG.fa.md) |
| 🔐 **安全策略** | [SECURITY.md](SECURITY.md) | |
| 🤝 **贡献指南** | [CONTRIBUTING.md](CONTRIBUTING.md) | |

## 📋 系统要求
- Android **7.0** 或更高版本（Android 13 及以上会在首次使用时请求通知权限）。
- 一个部署在你自己 Cloudflare 账户上的 [Cmail](https://github.com/Erfan-8910/Cmail) 面板，**版本 3.3.0 或更高**。
- 约 15 MB 可用空间。

## 🛠️ 自行构建
```bash
# 1) 玻璃界面 → android/app/src/main/assets/shell
cd shell && npm ci && npx vite build && cd ..

# 2) APK
cd android && ./gradlew assembleRelease
```
或者直接推送。**GitHub Actions** 会构建界面和 APK，生成包含文件大小与 SHA-256 的摘要，将 APK 保存为构建产物，并为每个 `v*` 标签发布一个版本。完整流程（包括签名密钥）请见 [BUILD.md](docs/BUILD.md)。

## ❓ 常见问题

<details>
<summary><b>我的邮件会经过我自己以外的服务器吗？</b></summary>

不会。应用打开的是你面板自己的地址，并直接调用其 `/api`。没有 Cmail 云服务，没有数据分析，也没有推送中转。
</details>

<details>
<summary><b>在小米 / 华为 / OPPO 手机上提醒来得很晚。</b></summary>

这些手机会激进地清理后台应用。在 Cmail 中打开 **设置 → 提醒 → 提醒健康状况**，把所有不是绿色的项目修好，然后在手机自身的设置中允许 Cmail **自启动**。[使用指南](docs/USAGE.md#-alerts)中有详细步骤。
</details>

<details>
<summary><b>应用提示我的面板版本太旧。</b></summary>

你的面板低于 3.3.0。请从 [Cmail releases](https://github.com/Erfan-8910/Cmail/releases/latest) 更新面板，然后在应用中点 **重试**。你的邮件和设置都会原样保留。
</details>

<details>
<summary><b>今后如何更新？</b></summary>

1.0.8 是首个版本。今后的每个版本都会使用同一把密钥签名，因此可以直接覆盖安装，并保留你的登录状态和设置。
</details>

## ⚠️ 免责声明

**对于从官方仓库以外的任何来源安装本应用，本项目不承担任何责任。**

唯一的官方构建版本位于 [Erfan-8910/Cmail-App](https://github.com/Erfan-8910/Cmail-App) 的 [Releases](../../releases/latest) 页面。来自其他网站、应用商店、频道或群组的副本可能经过篡改、已经过时或含有恶意内容。安装前，请将 APK 的 SHA-256 与同一版本附带的 `.sha256` 文件进行比对：

```bash
sha256sum Cmail_1.0.8.apk   # 必须与 Cmail_1.0.8.apk.sha256 一致
```

## 📜 许可证
[GPL-3.0](LICENSE)。与它所属的面板享有同样的自由：使用它、研究它、修改它、分享它，并在分享时保持开源。

<div align="center">

由 [Erfan](https://github.com/Erfan-8910) 用心打造 · 如果 Cmail 帮你省下了每月的账单，点一颗 ⭐ 就是最好的感谢。

</div>
