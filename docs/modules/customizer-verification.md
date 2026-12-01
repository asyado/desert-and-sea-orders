# Проверка Customizer · 28.11.2026

Проверено в Chromium через playwright-cli на локальном HTTP-сервере.

| Проверка | Результат |
|---|---|
| Все настройки | 91 обычный контрол меняет стили настоящих элементов; 4 hover-контрола проверены наведением |
| Сохранение и история | 37 проверок: алиасы, переопределения, Undo/Redo, один жест = одно действие, оригинал, варианты, восстановление удалённого варианта, JSON roundtrip, отклонение повреждённых данных, восстановление после reload |
| Адаптивность | 51 проверка на 320/390/768/1147/1440, реальные viewport iframe, горизонтальная прокрутка, карта, крайние размеры и ±20° подписи, mobile focus trap/inert/Escape |
| Устойчивость и CSS | 13 проверок: label/error associations, фокус, некорректный HEX, доступные веса, CSS roundtrip на 320/1147/1440, пустое имя, запрет localStorage |
| Исходный вид | Сопоставлены 25 вычисленных свойств элементов оригинала и текущей страницы на пяти ширинах. Макет, типографика, цвета и геометрия сохранены; при первом прогреве шрифтов встречается субпиксельная разница ширины текста до 0.05px |
| Контент | SHA256 index.html совпадает с резервной копией до работы; файл не изменялся |
| Навигация | Проверены 6 быстрых переходов и настоящий CTA меню; tel, mailto и Google Maps сохранены |
| Изоляция | Обычный index.html игнорирует настройки; при input iframe сохраняет документ/scroll, resize не возникает; style-атрибутов нет |
| Доступность панели | axe-core 4.14.1: 0 нарушений WCAG A/AA на desktop и 320px, все группы раскрыты; iframe исключён из проверки панели |
| HTML | html-validate customizer.html: 0 ошибок |
| Статический UI-аудит | audit_project.py --mode strict: 0 ошибок, 0 предупреждений |
| DESIGN.md | designmd lint: 0 ошибок; 5 предупреждений о палитре, описанной вне frontmatter components (существующая модель ручного отражения runtime-токенов) |
| Синтаксис | node --check для main.js, customizer.js, registry, notify и локального сервера: успешно |
| Репозиторий | git diff --check: успешно |
| Локальный сервер | /, customizer.html, index.html, vars.css, main.js, favicon: HTTP 200 |
| Консоль | В штатной работе 0 ошибок и предупреждений; при намеренном запрете localStorage выводится диагностическое предупреждение |
| Сборка | bin/build-assets.php отсутствует в исходном статическом прототипе; новая сборка не добавлялась |

Команды браузерных сценариев приведены в [customizer.md](customizer.md).
Тестовые npm-инструменты запускались отдельно, зависимостей приложения не добавлено.

Изменены: `styles.css`, `AGENTS.md`, `DESIGN.md`.

Добавлены:

- `customizer.html`;
- `assets/css/main.css`, `assets/css/base/vars.css`, `assets/css/blocks/tweaker.css`,
  `assets/css/customizer-runtime.css`, `assets/css/customizer-viewport.css`;
- `assets/js/main.js`, `assets/js/modules/customizer.js`,
  `assets/js/modules/customizer-registry.js`, `assets/js/modules/notify.js`;
- `assets/icons/customizer.svg`;
- `bin/serve-customizer.cjs`, `premium-ui.json`;
- четыре `tests/customizer-*.browser.js`;
- `docs/modules/customizer.md` и этот отчёт.

Вручную остаются другие браузеры/ОС, скринридер, реальный touch и экранная клавиатура,
системные диалоги цвета/шрифта, итоговый контраст выбранного эксперимента и открытие
телефона/почты/маршрута на реальном устройстве. Полная проверка W3C не запускалась.
