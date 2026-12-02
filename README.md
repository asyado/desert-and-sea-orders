# DESERT & SEA

Сайт кофейни в Эйлате: меню, каталог кофе и товаров для дома, корзина, доставка и самовывоз, PHP-админка и письма о заказах.

Стек: PHP 8.3, SQLite/PDO, Apache, нативные JavaScript ES modules и CSS. Composer, npm и отдельный сервер БД для запуска не нужны.

## Быстрый локальный запуск

Нужны Git и Docker с Docker Compose. Все команды выполняются в корне клонированного репозитория.

1. Запустите Docker Desktop (либо Docker Engine с Compose).
2. Соберите и запустите окружение:

   ```sh
   docker compose up -d --build
   ```

3. Проверьте состояние и создайте своего администратора:

   ```sh
   docker compose ps -a
   docker compose exec --user www-data webserver php bin/admin-user.php
   ```

   Введите логин и пароль минимум из 8 символов. Готовой учётной записи и стандартного пароля нет. Пароль вводится через stdin; терминал может показывать ввод.

4. Откройте [сайт](http://localhost:8081/), [админку](http://localhost:8081/admin/) и [Mailpit](http://localhost:8026/).

Одноразовый сервис init готовит права, создаёт SQLite из config/seed.json и включает локальное оформление с Mailpit. Повторный запуск сохраняет существующую базу и настройки. Обработчик писем и очистки запускается после готовности сайта.

Mailpit перехватывает тестовые письма и не отправляет их наружу. Цены и часть изображений демонстрационные. Локальный режим разрешает оформление демотоваров для проверки.

Порты привязаны к 127.0.0.1. Для других портов скопируйте .env.example в .env и измените DS_HTTP_PORT / DS_MAILPIT_PORT. Файл .env не публикуется.

## Данные и остановка

SQLite, загруженные изображения и Mailpit находятся в отдельных Docker volumes. Эти данные не попадают в Git. Новая установка получает начальный каталог, а не содержимое рабочей базы владельца.

```sh
docker compose stop
docker compose up -d
```

Команда docker compose down удаляет контейнеры и сеть, сохраняя тома. Не добавляйте -v, если хотите сохранить базу, загрузки и письма.

Текущий прежний проект на localhost:8080 и volumes desert-sea-orders-data / desert-sea-mailpit-data независимы от нового окружения. Их перенос не выполняется автоматически. Старый Docker override сохранён для обслуживания прежнего запуска; для новой установки он не нужен.

## Сборка и проверки

Сначала подготовьте временный каталог для PHP-тестов (особенно на Linux):

```sh
docker compose exec webserver sh -c 'mkdir -p tests/.runtime && chown www-data:www-data tests/.runtime'
docker compose exec webserver php bin/build-assets.php
docker compose exec --user www-data webserver php tests/admin.php
docker compose exec --user www-data webserver php tests/catalog.php
docker compose logs --tail 30 order-worker
```

Сборщик обновляет assets/build/ и формирует dist/. Файлы assets/build/ хранятся в Git вместе с исходниками; dist/ игнорируется и пересоздаётся. PHP-тесты выше используют временные базы. Другие интеграционные проверки описаны в ADMIN-README.md; старые браузерные обёртки bin/test-*.cjs используют прежние контейнер desert-sea-web и порт 8080. Они не являются командами нового быстрого запуска.

## Структура

- app/, config/, templates/, index.php: PHP-приложение и начальные данные.
- assets/: исходные стили, JavaScript, изображения и собранные ассеты.
- bin/: установка, сборка, обслуживание и проверки.
- docker/, Dockerfile, compose.yaml: самостоятельное локальное окружение.
- docs/: спецификации, модули, интеграции и правила проекта.
- tests/: проверочные сценарии; временные результаты не публикуются.

Подробности админки, миграций и хостинга: [ADMIN-README.md](ADMIN-README.md). Устройство Docker: [docs/modules/local-docker.md](docs/modules/local-docker.md).

## Подготовка Git

В репозиторий входят исходники, начальные данные без покупателей и секретов, документация, тесты и assets/build/. Рабочие SQLite, загрузки, секреты, .env, резервные копии, временные отчёты и ZIP-архивы исключены.

Перед коммитом пересоберите ассеты, проверьте git status и git diff --cached. Публикация кода не переносит рабочие данные и не публикует сайт на хостинге.

## Хостинг

Локальный compose использует DS_ENV=local, HTTP и Mailpit. Для реального сайта нужен отдельный production-запуск: PHP 8.1+, HTTPS, DS_ENV=production, хранилище вне DocumentRoot, реальные SMTP-настройки и фоновые задания. На PHP-хостинг загружается содержимое dist/ с .htaccess; рабочие БД и uploads не заменяются. Подробности: [регламент выпуска](docs/modules/assets-build.md).
