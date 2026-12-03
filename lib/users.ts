import bcrypt from "bcryptjs";
import { getDb } from "@/lib/db";
import type { Role } from "@/lib/session";

export type PublicUser = {
  id: number;
  username: string;
  displayName: string;
  role: Role;
  phone: string;
  mobile: string;
  createdAt: string;
};

type UserRow = {
  id: number;
  username: string;
  password_hash: string;
  display_name: string;
  role: Role;
  phone: string;
  mobile: string;
  created_at: string;
};

function mapUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    phone: row.phone,
    mobile: row.mobile,
    createdAt: row.created_at,
  };
}

export function listUsers() {
  const rows = getDb()
    .prepare("SELECT * FROM users ORDER BY role = 'admin' DESC, id ASC")
    .all() as UserRow[];
  return rows.map(mapUser);
}

export function getUserById(id: number) {
  const row = getDb().prepare("SELECT * FROM users WHERE id = ?").get(id) as UserRow | undefined;
  return row ? mapUser(row) : null;
}

export function verifyLogin(username: string, password: string) {
  const row = getDb().prepare("SELECT * FROM users WHERE username = ?").get(username) as UserRow | undefined;
  if (!row) return null;
  if (!bcrypt.compareSync(password, row.password_hash)) return null;
  return mapUser(row);
}

export function createSalesUser(input: {
  username: string;
  password: string;
  displayName: string;
  phone: string;
  mobile: string;
}) {
  const hash = bcrypt.hashSync(input.password, 10);
  const result = getDb()
    .prepare(
      `INSERT INTO users (username, password_hash, display_name, role, phone, mobile, created_at)
       VALUES (?, ?, ?, 'sales', ?, ?, ?)`,
    )
    .run(input.username, hash, input.displayName, input.phone, input.mobile, new Date().toISOString());
  return Number(result.lastInsertRowid);
}
