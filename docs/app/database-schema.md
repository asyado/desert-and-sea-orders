# Схема SQLite · версия 1

Создание: config/schema.sql и CLI bin/setup.php; начальный импорт config/seed.json выполняется один раз.
Все SQL-запросы приложения находятся в app/models/. Схема, setup и backup — инфраструктурные CLI.

| Таблица | Поля и назначение |
|---|---|
| settings | name PK, value JSON, revision; данные секций, контактов, рейтинга и SEO |
| administrators | единственный id=1, уникальный username, password_hash, version для отзыва сессий |
| login_limits | хеш ключа IP/логина, attempts, started; окно 15 минут, старые ключи очищаются при неудаче |
| menu_categories | id, name, position, visible, archived, revision |
| menu_items | id, category_id FK, name, description, price TEXT, position, visible, archived, revision |
| products | id, category beans/homeware, name, subtitle, description, price INTEGER в агоротах, unit, available, demo_price, illustrative, image JSON, position, visible, archived, revision |
| opening_hours | id, уникальный weekday 0=Вс…6=Сб, name, opens, closes, closed, revision |
| hour_exceptions | id, уникальная date YYYY-MM-DD, name, opens, closes, closed, archived, revision |

Флаг archived означает обратимое удаление; физического удаления контентных записей в UI нет.
Категория скрывает/архивирует входящие позиции на публичной странице, не меняя сами позиции.
revision увеличивается при каждом изменении; UPDATE использует WHERE revision = переданное значение.
Групповые настройки сохраняются транзакцией целиком. version администратора отзывает старые сессии.
Серверных корзин, таблицы заказов и персональных данных покупателей нет.


## Версия 2 · 30.11.2026

products.packages TEXT NOT NULL DEFAULT '{}' — JSON-объект с ключами 250, 500, 1000
и целыми ценами в агоротах. Только включённые фасовки входят в объект; у homeware объект пустой.
price/unit сохраняют цену и вес первой доступной фасовки для общего списка.
schema_migrations(name PK, applied_at) — маркер повторяемых миграций.
Миграция 20261130-catalog-packages добавляет столбец, переносит существующие цены
и добавляет гейзерную кофеварку и френч-пресс один раз; CLI bin/migrate-catalog.php.
Новые установки получают актуальную схему и маркер сразу из bin/setup.php.
