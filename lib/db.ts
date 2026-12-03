import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const globalForDb = globalThis as unknown as { quotationDb?: Database.Database };
let migrated = false;

function migrate(db: Database.Database) {
  const columns = new Set(
    (db.prepare("PRAGMA table_info(quotations)").all() as Array<{ name: string }>).map((column) => column.name),
  );
  const add = (name: string, definition: string) => {
    if (!columns.has(name)) db.exec(`ALTER TABLE quotations ADD COLUMN ${definition}`);
  };
  add("items_json", "items_json TEXT");
  add("service_types", "service_types TEXT");
  add("note3_mode", "note3_mode TEXT");
  add("conversion_fee", "conversion_fee INTEGER");
  add("note3_custom", "note3_custom TEXT");
  add("payment_day", "payment_day INTEGER");
  add("note7_mode", "note7_mode TEXT");
  add("note7_custom", "note7_custom TEXT");

  const pending = db
    .prepare(
      `SELECT id, service_type, job_title, rate_regular, rate_ot134, rate_ot167, rate_ot2, rate_ot267, paid_leave_bearer
       FROM quotations WHERE items_json IS NULL OR items_json = ''`,
    )
    .all() as Array<{
    id: number;
    service_type: string;
    job_title: string;
    rate_regular: number;
    rate_ot134: number;
    rate_ot167: number;
    rate_ot2: number;
    rate_ot267: number;
    paid_leave_bearer: string;
  }>;
  const update = db.prepare(
    `UPDATE quotations SET items_json = ?, service_types = ?, note3_mode = 'standard', conversion_fee = 15000,
      note3_custom = '', payment_day = 10, note7_mode = 'standard', note7_custom = '' WHERE id = ?`,
  );
  for (const row of pending) {
    update.run(
      JSON.stringify([
        {
          jobTitle: row.job_title,
          rateRegular: row.rate_regular,
          rateOt134: row.rate_ot134,
          rateOt167: row.rate_ot167,
          rateOt2: row.rate_ot2,
          rateOt267: row.rate_ot267,
        },
      ]),
      JSON.stringify(row.service_type ? [row.service_type] : ["短期人力派遣"]),
      row.id,
    );
  }
}

export function getDb() {
  if (!globalForDb.quotationDb) {

  const dir = path.join(process.cwd(), "data");
  fs.mkdirSync(dir, { recursive: true });
  const db = new Database(path.join(dir, "quotation.db"));
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.pragma("busy_timeout = 5000");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      display_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'sales')),
      phone TEXT NOT NULL DEFAULT '',
      mobile TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS quotations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_by INTEGER NOT NULL REFERENCES users(id),
      client_name TEXT NOT NULL,
      service_type TEXT NOT NULL,
      job_title TEXT NOT NULL,
      rate_regular INTEGER NOT NULL,
      rate_ot134 INTEGER NOT NULL,
      rate_ot167 INTEGER NOT NULL,
      rate_ot2 INTEGER NOT NULL,
      rate_ot267 INTEGER NOT NULL,
      quote_date TEXT NOT NULL,
      paid_leave_bearer TEXT NOT NULL,
      sales_name TEXT NOT NULL,
      sales_phone TEXT NOT NULL,
      sales_mobile TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_quotations_date ON quotations(quote_date);
    CREATE INDEX IF NOT EXISTS idx_quotations_client ON quotations(client_name);
  `);
  globalForDb.quotationDb = db;
  }
  if (!migrated) {
    migrate(globalForDb.quotationDb);
    migrated = true;
  }
  return globalForDb.quotationDb;
}
