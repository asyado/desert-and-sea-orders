# Опциональный домашний экран iPhone

Не подключён в чистом шаблоне. Добавлять, если это входит в задачу проекта.

1. Подготовить оригинальные квадратные иконки бренда 180px Apple, 192/512px manifest.
   Непрозрачный фон, отступы, без нарисованного скругления. У link нет srcset; sizes обязателен.
2. Создать manifest.webmanifest: name/short_name/lang, относительные id/start_url/scope,
   display=standalone, background_color/theme_color и icons. Подпапки должны работать.
3. Подключить manifest, apple-touch-icon, theme-color, apple-mobile-web-app-capable/title,
   status-bar-style=default. Добавить manifest.webmanifest в config.extra_files; icons
   из manifest попадут в dist автоматически, Apple icon — из HTML link.
4. Протестировать выпуск по HTTPS на настоящем iPhone: Safari → Поделиться → На экран
   «Домой» → при наличии включить «Открывать как веб-приложение» → Добавить.
5. Проверить иконку, подпись, отдельное окно, прокрутку и внешние ссылки.

Service worker, офлайн-кэш, push и автоматические баннеры установки не входят в эту
настройку. Не добавлять вечный офлайн-кэш по умолчанию: меню и контакты должны обновляться.
