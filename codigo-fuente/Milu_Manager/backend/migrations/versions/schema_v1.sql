CREATE TABLE products (
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    normalized TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL CHECK(active IN(0,1)),
    unit TEXT NOT NULL CHECK(unit IN('unidad','docena','evento'))
) STRICT;

CREATE TABLE flavors (
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    normalized TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL CHECK(active IN(0,1))
) STRICT;

CREATE TABLE payment_methods (
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    normalized TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL CHECK(active IN(0,1))
) STRICT;

CREATE TABLE toppings (
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id INTEGER PRIMARY KEY,
    name TEXT NOT NULL,
    normalized TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL CHECK(active IN(0,1)),
    cost INTEGER NOT NULL CHECK(cost>0)
) STRICT;

CREATE TABLE variants (
    created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    id INTEGER PRIMARY KEY,
    product INTEGER NOT NULL REFERENCES products,
    flavor INTEGER NOT NULL REFERENCES flavors,
    active INTEGER NOT NULL CHECK(active IN(0,1)),
    UNIQUE(product,flavor)
) STRICT;

CREATE TABLE recipes (
    id INTEGER PRIMARY KEY,
    variant INTEGER NOT NULL REFERENCES variants,
    version INTEGER NOT NULL CHECK(version>0),
    labor INTEGER NOT NULL CHECK(labor>=0),
    indirect INTEGER NOT NULL CHECK(indirect>=0),
    base INTEGER NOT NULL CHECK(base>=labor+indirect),
    manual INTEGER CHECK(manual>0),
    created TEXT NOT NULL,
    UNIQUE(variant,version)
) STRICT;

CREATE TABLE ingredients (
    id INTEGER PRIMARY KEY,
    recipe INTEGER NOT NULL REFERENCES recipes,
    position INTEGER NOT NULL,
    name TEXT NOT NULL,
    qty TEXT NOT NULL CHECK(length(qty)>0 AND qty NOT GLOB '*[^0-9.]*' AND qty GLOB '*[1-9]*'),
    used TEXT NOT NULL CHECK(used IN ('g','kg','ml','L','und')),
    bought TEXT NOT NULL CHECK((used IN ('g','kg') AND bought IN ('g','kg')) OR (used IN ('ml','L') AND bought IN ('ml','L')) OR (used='und' AND bought='und')),
    price INTEGER NOT NULL CHECK(price>=0),
    cost INTEGER NOT NULL CHECK(cost>=0),
    UNIQUE(recipe,position)
) STRICT;

CREATE TABLE overrides (
    product INTEGER NOT NULL REFERENCES products,
    topping INTEGER NOT NULL REFERENCES toppings,
    cost INTEGER CHECK(cost>0),
    available INTEGER NOT NULL CHECK(available IN(0,1)),
    PRIMARY KEY(product,topping)
) STRICT;

CREATE TABLE settings (
    key TEXT PRIMARY KEY NOT NULL,
    value TEXT NOT NULL
) STRICT;

CREATE TABLE operations (
    token TEXT PRIMARY KEY NOT NULL,
    digest TEXT NOT NULL,
    result TEXT NOT NULL,
    committed TEXT NOT NULL
) STRICT;

CREATE TABLE orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    client TEXT NOT NULL,
    phone TEXT NOT NULL,
    notes TEXT NOT NULL,
    registered TEXT NOT NULL,
    scheduled TEXT NOT NULL,
    delivered TEXT,
    cancelled TEXT,
    state TEXT NOT NULL CHECK(state IN('Pendiente','En preparación','Listo para entregar','Entregado','Cancelado')),
    revision INTEGER NOT NULL CHECK(revision>0),
    CHECK((state='Entregado')=(delivered IS NOT NULL)),
    CHECK((state='Cancelado')=(cancelled IS NOT NULL))
) STRICT;

CREATE TABLE items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    position INTEGER NOT NULL DEFAULT 0 CHECK(position>=0),
    ord INTEGER NOT NULL REFERENCES orders,
    variant INTEGER NOT NULL REFERENCES variants,
    recipe INTEGER NOT NULL REFERENCES recipes,
    product_name TEXT NOT NULL,
    flavor_name TEXT NOT NULL,
    unit TEXT NOT NULL,
    qty INTEGER NOT NULL CHECK(qty>0),
    base INTEGER NOT NULL CHECK(base>=0),
    rate TEXT NOT NULL,
    manual INTEGER CHECK(manual>0),
    cost INTEGER NOT NULL CHECK(cost>=base),
    price INTEGER NOT NULL CHECK(price>0)
) STRICT;

CREATE TABLE extras (
    item INTEGER NOT NULL REFERENCES items ON DELETE CASCADE,
    topping INTEGER NOT NULL REFERENCES toppings,
    name TEXT NOT NULL,
    cost INTEGER NOT NULL CHECK(cost>0),
    source TEXT NOT NULL CHECK(source IN('Universal','Personalizado')),
    PRIMARY KEY(item,topping)
) STRICT;

CREATE TABLE movements (
    id INTEGER PRIMARY KEY,
    ord INTEGER NOT NULL REFERENCES orders,
    amount INTEGER NOT NULL,
    method INTEGER NOT NULL REFERENCES payment_methods,
    name TEXT NOT NULL,
    occurred TEXT NOT NULL,
    original INTEGER UNIQUE REFERENCES movements,
    token TEXT NOT NULL REFERENCES operations DEFERRABLE INITIALLY DEFERRED,
    CHECK((amount>0 AND original IS NULL) OR (amount<0 AND original IS NOT NULL))
) STRICT;

CREATE TABLE history (
    id INTEGER PRIMARY KEY,
    ord INTEGER NOT NULL REFERENCES orders,
    action TEXT NOT NULL,
    occurred TEXT NOT NULL,
    token TEXT NOT NULL REFERENCES operations DEFERRABLE INITIALLY DEFERRED,
    before_json TEXT,
    after_json TEXT NOT NULL
) STRICT;

CREATE TABLE drafts (
    key TEXT PRIMARY KEY NOT NULL,
    ord INTEGER UNIQUE REFERENCES orders,
    revision INTEGER,
    payload TEXT NOT NULL,
    saved TEXT NOT NULL,
    version INTEGER NOT NULL CHECK(version>0),
    CHECK((ord IS NULL AND key='nuevo' AND revision IS NULL) OR (ord IS NOT NULL AND key=CAST(ord AS TEXT) AND revision>0))
) STRICT;

CREATE INDEX scheduled_orders ON orders(scheduled,id);

CREATE INDEX delivered_orders ON orders(delivered);

CREATE INDEX state_date ON orders(state,scheduled);

CREATE INDEX client_orders ON orders(client COLLATE NOCASE);

CREATE INDEX order_lines ON items(ord);

CREATE INDEX order_payments ON movements(ord);

CREATE INDEX cash_date ON movements(occurred);

CREATE INDEX order_events ON history(ord);

CREATE TRIGGER valid_refund BEFORE INSERT ON movements WHEN NEW.original IS NOT NULL AND NOT EXISTS(SELECT 1 FROM movements p WHERE p.id=NEW.original AND p.original IS NULL AND p.ord=NEW.ord AND p.amount=-NEW.amount AND p.method=NEW.method AND p.name=NEW.name) BEGIN SELECT RAISE(ABORT,'invalid refund'); END;

CREATE TRIGGER immutable_movement BEFORE UPDATE ON movements BEGIN SELECT RAISE(ABORT,'immutable'); END;

CREATE TRIGGER retain_movement BEFORE DELETE ON movements BEGIN SELECT RAISE(ABORT,'immutable'); END;

CREATE TRIGGER immutable_recipe BEFORE UPDATE ON recipes BEGIN SELECT RAISE(ABORT,'immutable'); END;

CREATE TRIGGER immutable_ingredient BEFORE UPDATE ON ingredients BEGIN SELECT RAISE(ABORT,'immutable'); END;

CREATE TRIGGER immutable_event BEFORE UPDATE ON history BEGIN SELECT RAISE(ABORT,'immutable'); END;

CREATE TRIGGER valid_recipe BEFORE INSERT ON items WHEN NOT EXISTS(SELECT 1 FROM recipes WHERE id=NEW.recipe AND variant=NEW.variant) BEGIN SELECT RAISE(ABORT,'recipe mismatch'); END;

CREATE TRIGGER stamp_products AFTER UPDATE OF active ON products BEGIN UPDATE products SET updated=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TRIGGER stamp_flavors AFTER UPDATE OF active ON flavors BEGIN UPDATE flavors SET updated=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TRIGGER stamp_payment_methods AFTER UPDATE OF active ON payment_methods BEGIN UPDATE payment_methods SET updated=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TRIGGER stamp_toppings AFTER UPDATE OF active ON toppings BEGIN UPDATE toppings SET updated=CURRENT_TIMESTAMP WHERE id=NEW.id; END;

CREATE TRIGGER stamp_variants AFTER UPDATE OF active ON variants BEGIN UPDATE variants SET updated=CURRENT_TIMESTAMP WHERE id=NEW.id; END;
