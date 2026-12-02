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
В версии 1 серверных корзин и заказов не было. Текущая схема заказов описана ниже в версии 4.


## Версия 2 · 30.11.2026

products.packages TEXT NOT NULL DEFAULT '{}' — JSON-объект с ключами 250, 500, 1000
и целыми ценами в агоротах. Только включённые фасовки входят в объект; у homeware объект пустой.
price/unit сохраняют цену и вес первой доступной фасовки для общего списка.
schema_migrations(name PK, applied_at) — маркер повторяемых миграций.
Миграция 20261130-catalog-packages добавляет столбец, переносит существующие цены
и добавляет гейзерную кофеварку и френч-пресс один раз; CLI bin/migrate-catalog.php.
Новые установки получают актуальную схему и маркер сразу из bin/setup.php.

## Версия 3 · 01.12.2026

hour_exceptions.end_date TEXT NOT NULL DEFAULT '' — последний день диапазона включительно.
Пустое значение трактуется как date. date остаётся уникальной датой начала; name — текст сообщения гостям.
Миграция 20261201-exception-ranges (bin/migrate-hours.php) добавляет столбец и заполняет конец
существующих записей их начальной датой, не меняя сообщения, часы, архив или ревизии.
Новые установки получают столбец и маркер сразу. Дополнительных таблиц для сортировки нет:
меняются position и revision в products/menu_items, транзакция и снимок всего активного списка.

## Версия 4 · заказы покупателей · 01.12.2026

Миграция `20261201-customer-orders`, CLI `bin/migrate-customer-orders.php`, определения в `config/customer-orders.sql` и общей схеме. Повторный запуск ничего не меняет. Каталог/настройки предыдущих версий сохраняются; checkout по умолчанию выключен.

- `customer_orders`: id PK, number UNIQUE, request_key UNIQUE nullable, request_hash nullable, status CHECK(new/contacted/confirmed/preparing/ready/shipped/delivered/cancelled), fulfillment CHECK(delivery/pickup); first_name/last_name/phone/email, city/street/house/apartment/entrance/floor/customer_note; subtotal/delivery_fee/delivery_threshold/delivery_rate INTEGER >=0; scheduled_at/confirmed_at/next_contact_at/completed_at/anonymized_at nullable; paid CHECK(0/1), cancel_reason nullable, created_at/updated_at, revision default 1.
- `customer_order_items`: id PK, order_id FK, product_id nullable (историческая ссылка без каскадного удаления), name/category/weight/grind/unit/unit_price/quantity. Цена INTEGER >0, количество 1–99, веса 0/250/500/1000, unique(order_id,product_id,weight,grind). Текущий состав — снимок; первоначальный состав остаётся в событии creation.
- `customer_order_events`: id PK, order_id FK, event_type, from_status/to_status nullable, details JSON снимков товаров и сумм, note nullable, created_at, actor_id nullable. Контакты не дублируются; свободные заметки очищаются при обезличивании.
- `customer_order_mail`: id PK, order_id FK, kind CHECK(client/manager), state CHECK(pending/sending/sent/failed/suppressed), attempts, next_attempt_at, sent_at/error_code nullable; unique(order_id,kind). Адреса и тела писем не хранятся.
- `customer_order_limits`: key PK (HMAC без IP), attempts, started (unix seconds). Просроченные записи удаляются при новом запросе.
- Индексы: status+created_at, completed_at, events.order_id, mail.state+next_attempt_at. Позиции/очередь индексируются также уникальными индексами по order_id.

Даты/время в БД — UTC `Y-m-d H:i:s`, включая scheduled_at и next_contact_at. Формы и расписание — Asia/Jerusalem, преобразование на сервере. День/время открытия включительно, закрытия исключительно. День выполнения обезличивания рассчитывается календарно по Эйлату, затем сравнивается как абсолютное время.

Приватные settings: orders_enabled, order_delivery_threshold, order_delivery_rate, order_request_secret (случайный ключ HMAC), order_smtp (несекретные параметры SMTP), order_manager_email_enabled. Пароля SMTP в БД нет. Не экспортировать весь settings в публичный JSON; `/orders` отдаёт только разрешённые поля.

Существующие тарифы сохраняются в каждом заказе. При очистке контакты/адрес/комментарии и причина отмены стираются, request_key/hash NULL, заметки событий NULL, очередь suppressed, revision увеличивается. Уникальный номер, даты, состав и суммы остаются для учёта.

### Предпочтение оплаты · 01.12.2026
customer_orders.payment_method TEXT NOT NULL DEFAULT 'manager', CHECK IN ('cash','card','manager'). Предпочтение при получении, независимо от paid. CLI bin/migrate-customer-orders.php идемпотентно применяет миграцию 20261201-order-payment-method; существующим заказам назначает manager, суммы/статусы/контакты сохраняет. HTTP схему не меняет.
