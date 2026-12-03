import fs from "fs";
import bcrypt from "bcryptjs";
import { getDb } from "../lib/db";

function loadEnv(file: string) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const index = trimmed.indexOf("=");
    if (index < 0) continue;
    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv(".env.local");

const username = process.env.ADMIN_USERNAME?.trim();
const password = process.env.ADMIN_PASSWORD ?? "";
const displayName = process.env.ADMIN_DISPLAY_NAME?.trim() || "管理員";
const phone = process.env.ADMIN_PHONE?.trim() ?? "";
const mobile = process.env.ADMIN_MOBILE?.trim() ?? "";

if (!username || !password) {
  console.error("請在 .env.local 設定 ADMIN_USERNAME 與 ADMIN_PASSWORD");
  process.exit(1);
}

const db = getDb();
const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username) as { id: number } | undefined;
if (existing) {
  console.log(`管理員帳號 ${username} 已存在，沒有改密碼。`);
  process.exit(0);
}

db.prepare(
  `INSERT INTO users (username, password_hash, display_name, role, phone, mobile, created_at)
   VALUES (?, ?, ?, 'admin', ?, ?, ?)`,
).run(username, bcrypt.hashSync(password, 10), displayName, phone, mobile, new Date().toISOString());

console.log(`已建立管理員 ${username}`);
