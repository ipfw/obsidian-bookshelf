# Bookshelf

Your personal bookshelf and reading tracker in Obsidian.
Access all your book notes in one place, track your reading progress, and gain insights into your reading habits.

![screenshots](docs/static/img/screenshots.gif)

## Documentation

For detailed instructions on how to set up and use Bookshelf, see
the [Bookshelf documentation](https://weph.github.io/obsidian-bookshelf/).

## Reporting Bugs / Requesting Features / Contributing

If something isn't working as expected, or if you have an idea for a new feature:

1. First, check the [list of open issues](https://github.com/weph/obsidian-bookshelf/issues) to see if it has already
   been reported.
2. If it exists, give it a 👍 to help with prioritization
3. If it doesn't exist yet, [create a new issue](https://github.com/weph/obsidian-bookshelf/issues/new).

I'm not looking for code contributions. I work as a software developer full-time and this is a side project I do for
fun, so I'd like to keep it that way. Pull-requests require code reviews and discussions, sometimes about changes I'm
not even interested in. With AI tools it has become easy to swamp a project with changes. I don't have time for that.

## No AI used

No GenAI, AI Coding Agent, or similar tools were used to write this code. All this is human-made slop.

## Support

This plugin is completely free to use. That said, developing and maintaining software takes time and energy.
If Bookshelf has been helpful to you, consider supporting its development.

[![GitHub Sponsors](https://img.shields.io/static/v1?label=Sponsor&message=%E2%9D%A4&logo=GitHub&color=%23fe8e86)](https://github.com/sponsors/weph)
<a href="https://www.buymeacoffee.com/weph" target="_blank"><img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me A Coffee" style="height: 20px !important;" ></a>

## Доработки для kepano

В этой версии добавлены фильтр **Статус карточки** по YAML `status` и синхронизация отметки **Finish**: в карточке устанавливаются `status: "[[прочитано]]"` и `last` с выбранной датой окончания. При **Start** устанавливаются `status: "[[читаю]]"` и `last` с выбранной датой начала. При **Pause** — `status: "[[отложено]]"` и `last`, при **Abandon** — `status: "[[брошено]]"` и `last`. Запись работает и при сохранении истории в ежедневную заметку.

Статус книги в библиотеке берётся из YAML `status`: `читаю` и `в процессе` — Reading, `прочитано` — Finished, `отложено` — Paused, `брошено` — Abandoned. При другом или пустом значении используется журнал чтения. **Read** у отложенной или брошенной книги возвращает `status: "[[читаю]]"`, `last` при этом не меняется. Графики и счётчики статистики по-прежнему строятся по журналу.

В окне книги показаны все книги серии по порядку, а даты — в формате из настроек.

### Установка и обновление

Нужны Node.js 22 и npm. После получения этого репозитория выполните:

```bash
git clone --branch kepano-customizations https://github.com/ipfw/obsidian-bookshelf.git
cd obsidian-bookshelf
npm ci
npm test
npm run build
```

Закройте Obsidian, сохраните копии `main.js`, `manifest.json`, `styles.css` из `.obsidian/plugins/bookshelf/` и скопируйте собранные файлы из `dist/` в эту папку. `data.json` содержит ваши настройки — сохраняйте его. Откройте Obsidian и проверьте фильтр и отметку Finish на тестовой карточке с выбранной датой. Для отката закройте Obsidian и верните сохранённые файлы.

Изменения основаны на upstream `0.21.3`. При обновлении объедините нужную версию upstream с этой веткой, разрешите конфликты, выполните тесты и сборку. Обновление через каталог Obsidian может перезаписать доработки.
