<div align="center">

<img src="public/favicon.svg" alt="TRACKICH" width="112">

# TRACKICH

**Куда уходит твоё время — по проектам, делам и книгам.**

Включаешь таймер на деле, а TRACKICH считает часы, прогресс по материалам и деньги за работу.<br>
Всё хранится в телефоне: без аккаунта, без сервера, без рекламы.

[![Release](https://img.shields.io/github/v/release/rozev-and/Trackich?style=flat-square&color=d71921&label=%D0%B2%D0%B5%D1%80%D1%81%D0%B8%D1%8F)](https://github.com/rozev-and/Trackich/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/rozev-and/Trackich/total?style=flat-square&color=333&label=%D1%81%D0%BA%D0%B0%D1%87%D0%B8%D0%B2%D0%B0%D0%BD%D0%B8%D0%B9)](https://github.com/rozev-and/Trackich/releases)
[![License](https://img.shields.io/badge/license-PolyForm_NC-333?style=flat-square)](LICENSE)
[![Android](https://img.shields.io/badge/Android-333?style=flat-square&logo=android&logoColor=white)](https://github.com/rozev-and/Trackich/releases/latest/download/TRACKICH.apk)

**Русский** · [English](README.en.md)

<br>

<img src="docs/media/home.png" alt="Главная" width="24%">&nbsp;<img src="docs/media/project.png" alt="Проект" width="24%">&nbsp;<img src="docs/media/task.png" alt="Материал" width="24%">&nbsp;<img src="docs/media/stats.png" alt="Статистика" width="24%">

</div>

<br>

## Скачать

<div align="center">

<a href="https://github.com/rozev-and/Trackich/releases/latest/download/TRACKICH.apk"><img src="https://img.shields.io/badge/%D0%A1%D0%BA%D0%B0%D1%87%D0%B0%D1%82%D1%8C_.apk-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Скачать APK" height="36"></a>

</div>

Скачай APK на телефон и открой. Android спросит разрешение ставить приложения из этого источника — разреши.
Новые версии приложение находит само и предлагает обновиться.

## Что умеет

- ⏱ **Таймер на любом деле.** Пауза, продолжение, помодоро. Забыл включить — добавь время задним числом.
- 📚 **Материалы.** Книги и курсы: страницы или уроки, процент пройденного, сколько осталось.
- 🗂 **Проекты.** Иконки, флаги стран и достопримечательности, свои цвета, цель на день, неделю, месяц или всего.
- 💰 **Деньги.** Ставка в час на проект или дело — видно, сколько заработано.
- 📊 **Статистика.** Карта активности, серии дней подряд, разбивка по проектам за неделю, месяц, всё время.
- 🔔 **Напоминания.** Если таймер забыт включённым, и вечером — если за день ничего не отмечено.
- 📱 **Виджет** на главный экран с текущим таймером.
- 🎨 **Свой вид.** Светлая и тёмная тема, палитры, шрифты для цифр, скругления.
- 💾 **Данные твои.** Архив одним файлом и таблица для Excel. Восстановление с отменой, если передумал.

## Перенос на другой телефон

1. **Настройки → Выгрузить все данные** — получится один файл.
2. На новом телефоне: **Настройки → Восстановить из архива.**

Ставишь поверх старой версии, которую собирал сам? Сначала сохрани архив: подпись отличается, и Android попросит удалить старое приложение.

## Собрать самому

Нужны Node.js 22+ и JDK 21.

```bash
npm ci
npm run dev        # в браузере
npm run app:apk    # APK в TRACKICH.apk
```

React, TypeScript, Vite, Tailwind, Capacitor.

<br>

<div align="center">

<sub>Сделал <a href="https://github.com/rozev-and">@rozev-and</a> · <a href="LICENSE">PolyForm Noncommercial 1.0.0</a></sub>

</div>
