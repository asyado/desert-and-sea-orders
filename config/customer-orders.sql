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
