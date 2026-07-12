import "dotenv/config";
import { config } from "dotenv";
config({ path: ".env.local" });
import pg from "pg";

const { Pool } = pg;

if (!process.env.DATABASE_URL) {
  console.error("Нет DATABASE_URL в .env.local");
  process.exit(1);
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const schema = `
CREATE TABLE IF NOT EXISTS cw_spaces (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('room','seat')),
  capacity INT NOT NULL DEFAULT 1,
  price_per_hour INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  sort INT NOT NULL DEFAULT 0,
  photos TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL DEFAULT '',
  badge TEXT NOT NULL DEFAULT '',
  floor TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  amenities TEXT[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS cw_bookings (
  id SERIAL PRIMARY KEY,
  space_id INT NOT NULL REFERENCES cw_spaces(id) ON DELETE CASCADE,
  client_name TEXT NOT NULL,
  client_phone TEXT NOT NULL,
  date TEXT NOT NULL,
  start_hour INT NOT NULL,
  end_hour INT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  price_total INT NOT NULL DEFAULT 0,
  paid BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cw_bookings_date ON cw_bookings(date);
CREATE INDEX IF NOT EXISTS idx_cw_bookings_space ON cw_bookings(space_id);
`;

// Апгрейд уже существующей базы (созданной до появления цен/статусов/CRM)
const upgrade = `
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS price_per_hour INT NOT NULL DEFAULT 0;
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS photos TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '';
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS badge TEXT NOT NULL DEFAULT '';
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS floor TEXT NOT NULL DEFAULT '';
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS location TEXT NOT NULL DEFAULT '';
ALTER TABLE cw_spaces ADD COLUMN IF NOT EXISTS amenities TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE cw_bookings ADD COLUMN IF NOT EXISTS price_total INT NOT NULL DEFAULT 0;
ALTER TABLE cw_bookings ADD COLUMN IF NOT EXISTS paid BOOLEAN NOT NULL DEFAULT FALSE;
UPDATE cw_bookings SET status = 'confirmed' WHERE status = 'active';
ALTER TABLE cw_bookings ALTER COLUMN status SET DEFAULT 'pending';
`;

async function consolidateOpenspace() {
  const { rows } = await pool.query(
    "SELECT id, capacity FROM cw_spaces WHERE type = 'seat' ORDER BY id"
  );
  if (rows.length <= 1) return; // уже объединено или мест ещё нет

  const totalCapacity = rows.reduce((sum, r) => sum + (r.capacity || 1), 0);
  console.log(
    `Объединяю ${rows.length} мест опенспейса в один общий лимит (${totalCapacity})...`
  );

  const ins = await pool.query(
    `INSERT INTO cw_spaces (name, type, capacity, price_per_hour, active, sort)
     VALUES ('Опенспейс', 'seat', $1, 0, TRUE, 10)
     RETURNING id`,
    [totalCapacity]
  );
  const poolId = ins.rows[0].id;
  const oldIds = rows.map((r) => r.id);

  await pool.query(
    `UPDATE cw_bookings SET space_id = $1 WHERE space_id = ANY($2::int[])`,
    [poolId, oldIds]
  );
  await pool.query(`DELETE FROM cw_spaces WHERE id = ANY($1::int[])`, [oldIds]);
  console.log("Опенспейс объединён в одно пространство с общим лимитом.");
}

async function main() {
  console.log("Создаю/обновляю таблицы...");
  await pool.query(schema);
  await pool.query(upgrade);
  await consolidateOpenspace();

  const { rows } = await pool.query("SELECT COUNT(*)::int AS n FROM cw_spaces");
  if (rows[0].n > 0) {
    console.log(`Пространства уже есть (${rows[0].n} шт.) — сид пропущен.`);
    await pool.end();
    return;
  }

  console.log("Добавляю залы...");
  await pool.query(
    `INSERT INTO cw_spaces (name, type, capacity, price_per_hour, sort) VALUES
     ('Малый зал', 'room', 6, 0, 1),
     ('Средний зал', 'room', 12, 0, 2),
     ('Большой зал', 'room', 30, 0, 3)`
  );

  console.log("Добавляю опенспейс (общий лимит 50 мест)...");
  await pool.query(
    `INSERT INTO cw_spaces (name, type, capacity, price_per_hour, sort) VALUES
     ('Опенспейс', 'seat', 50, 0, 10)`
  );

  console.log("Готово! Залы: 3, опенспейс: 50 мест. Цены за час задайте в админке.");
  await pool.end();
}

main().catch((e) => {
  console.error("Ошибка:", e.message);
  process.exit(1);
});
