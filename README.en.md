<div align="center">

<img src="public/favicon.svg" alt="TRACKICH" width="112">

# TRACKICH

**See where your time goes — by project, task and book.**

Start a timer on a task, and TRACKICH counts the hours, your progress through materials and what the work earned.<br>
Everything stays on your phone: no account, no server, no ads.

[![Release](https://img.shields.io/github/v/release/rozev-and/Trackich?style=flat-square&color=d71921&label=version)](https://github.com/rozev-and/Trackich/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/rozev-and/Trackich/total?style=flat-square&color=333&label=downloads)](https://github.com/rozev-and/Trackich/releases)
[![License](https://img.shields.io/badge/license-PolyForm_NC-333?style=flat-square)](LICENSE)
[![Android](https://img.shields.io/badge/Android-333?style=flat-square&logo=android&logoColor=white)](https://github.com/rozev-and/Trackich/releases/latest/download/TRACKICH.apk)

[Русский](README.md) · **English**

<br>

<img src="docs/media/home.png" alt="Home" width="24%">&nbsp;<img src="docs/media/project.png" alt="Project" width="24%">&nbsp;<img src="docs/media/task.png" alt="Material" width="24%">&nbsp;<img src="docs/media/stats.png" alt="Stats" width="24%">

</div>

<br>

## Download

<div align="center">

<a href="https://github.com/rozev-and/Trackich/releases/latest/download/TRACKICH.apk"><img src="https://img.shields.io/badge/Download_.apk-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Download APK" height="36"></a>

</div>

Download the APK on your phone and open it. Android will ask to allow installs from this source — allow it.
The app finds new versions by itself and offers to update. The interface is in Russian.

## Features

- ⏱ **A timer on any task.** Pause, resume, pomodoro. Forgot to start it — add time afterwards.
- 📚 **Materials.** Books and courses: pages or lessons, percent done, how much is left.
- 🗂 **Projects.** Icons, country flags and landmarks, your own colors, a goal per day, week, month or in total.
- 💰 **Money.** An hourly rate per project or task shows what you earned.
- 📊 **Stats.** Activity map, day streaks, breakdown by project for a week, a month or all time.
- 🔔 **Reminders.** When a timer was left running, and in the evening if nothing was logged that day.
- 📱 **Home-screen widget** with the running timer.
- 🎨 **Your look.** Light and dark themes, palettes, digit fonts, corner radius.
- 💾 **Your data.** A one-file archive and a table for Excel. Restoring can be undone if you change your mind.

## Moving to another phone

1. **Settings → Выгрузить все данные** (export all data) — you get one file.
2. On the new phone: **Settings → Восстановить из архива** (restore from archive).

## Build it yourself

You need Node.js 22+ and JDK 21.

```bash
npm ci
npm run dev        # in the browser
npm run app:apk    # APK in TRACKICH.apk
```

React, TypeScript, Vite, Tailwind, Capacitor.

<br>

<div align="center">

<sub>Made by <a href="https://github.com/rozev-and">@rozev-and</a> · <a href="LICENSE">PolyForm Noncommercial 1.0.0</a></sub>

</div>
