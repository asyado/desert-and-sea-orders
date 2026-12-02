CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS administrators (id INTEGER PRIMARY KEY CHECK(id = 1), username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS login_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, started INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS menu_categories (id INTEGER PRIMARY KEY, name TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS menu_items (id INTEGER PRIMARY KEY, category_id INTEGER NOT NULL REFERENCES menu_categories(id), name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '', price TEXT NOT NULL, position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, category TEXT NOT NULL CHECK(category IN ('beans','homeware')), name TEXT NOT NULL, subtitle TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', price INTEGER NOT NULL CHECK(price >= 0), unit TEXT NOT NULL DEFAULT '', available INTEGER NOT NULL DEFAULT 1, demo_price INTEGER NOT NULL DEFAULT 1, illustrative INTEGER NOT NULL DEFAULT 1, image TEXT NOT NULL, packages TEXT NOT NULL DEFAULT '{}', position INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS opening_hours (id INTEGER PRIMARY KEY, weekday INTEGER NOT NULL UNIQUE CHECK(weekday BETWEEN 0 AND 6), name TEXT NOT NULL, opens TEXT NOT NULL, closes TEXT NOT NULL, closed INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1);
CREATE TABLE IF NOT EXISTS hour_exceptions (id INTEGER PRIMARY KEY, date TEXT NOT NULL UNIQUE, end_date TEXT NOT NULL DEFAULT '', name TEXT NOT NULL, opens TEXT NOT NULL DEFAULT '', closes TEXT NOT NULL DEFAULT '', closed INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 1);

CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS customer_orders (
 id INTEGER PRIMARY KEY, number TEXT NOT NULL UNIQUE, request_key TEXT UNIQUE, request_hash TEXT,
 status TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','contacted','confirmed','preparing','ready','shipped','delivered','cancelled')),
 fulfillment TEXT NOT NULL CHECK(fulfillment IN ('delivery','pickup')),
 payment_method TEXT NOT NULL DEFAULT 'manager' CHECK(payment_method IN ('cash','card','manager')),
 first_name TEXT NOT NULL, last_name TEXT NOT NULL, phone TEXT NOT NULL, email TEXT NOT NULL DEFAULT '',
 city TEXT NOT NULL DEFAULT '', street TEXT NOT NULL DEFAULT '', house TEXT NOT NULL DEFAULT '', apartment TEXT NOT NULL DEFAULT '', entrance TEXT NOT NULL DEFAULT '', floor TEXT NOT NULL DEFAULT '', customer_note TEXT NOT NULL DEFAULT '',
 subtotal INTEGER NOT NULL CHECK(subtotal>=0), delivery_fee INTEGER NOT NULL CHECK(delivery_fee>=0), delivery_threshold INTEGER NOT NULL CHECK(delivery_threshold>=0), delivery_rate INTEGER NOT NULL CHECK(delivery_rate>=0),
 scheduled_at TEXT, confirmed_at TEXT, next_contact_at TEXT, paid INTEGER NOT NULL DEFAULT 0 CHECK(paid IN (0,1)), cancel_reason TEXT,
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL, completed_at TEXT, anonymized_at TEXT, revision INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS customer_order_items (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES customer_orders(id), product_id INTEGER,
 name TEXT NOT NULL, category TEXT NOT NULL CHECK(category IN ('beans','homeware')), weight INTEGER NOT NULL CHECK(weight IN (0,250,500,1000)), grind TEXT NOT NULL, unit TEXT NOT NULL,
 unit_price INTEGER NOT NULL CHECK(unit_price>0), quantity INTEGER NOT NULL CHECK(quantity BETWEEN 1 AND 99), UNIQUE(order_id,product_id,weight,grind)
);
CREATE TABLE IF NOT EXISTS customer_order_events (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES customer_orders(id), event_type TEXT NOT NULL,
 from_status TEXT, to_status TEXT, details TEXT NOT NULL DEFAULT '{}', note TEXT, created_at TEXT NOT NULL, actor_id INTEGER
);
CREATE TABLE IF NOT EXISTS customer_order_mail (
 id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL REFERENCES customer_orders(id), kind TEXT NOT NULL CHECK(kind IN ('client','manager')),
 state TEXT NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','sent','failed','suppressed')), attempts INTEGER NOT NULL DEFAULT 0,
 next_attempt_at TEXT NOT NULL, sent_at TEXT, error_code TEXT, UNIQUE(order_id,kind)
);
CREATE TABLE IF NOT EXISTS customer_order_limits (key TEXT PRIMARY KEY, attempts INTEGER NOT NULL, started INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS customer_orders_status ON customer_orders(status,created_at);
CREATE INDEX IF NOT EXISTS customer_orders_completed ON customer_orders(completed_at);
CREATE INDEX IF NOT EXISTS customer_order_events_order ON customer_order_events(order_id);
CREATE INDEX IF NOT EXISTS customer_order_mail_pending ON customer_order_mail(state,next_attempt_at);
