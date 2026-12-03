"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { deleteQuotation, insertQuotation, updateQuotation, validateQuotation } from "@/lib/quotations";
import type { QuotationInput } from "@/lib/template";
import { createSessionToken, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";
import { createSalesUser, verifyLogin } from "@/lib/users";

async function setSessionCookie(token: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function login(formData: FormData) {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "請輸入帳號與密碼" };
  const user = verifyLogin(username, password);
  if (!user) return { error: "帳號或密碼錯誤" };
  const token = await createSessionToken({
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  });
  await setSessionCookie(token);
  redirect("/quotations");
}

export async function logout() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function createQuotation(input: QuotationInput) {
  const session = await getSession();
  if (!session) return { error: "請先登入" };
  const parsed = validateQuotation(input);
  if (!parsed.ok) return { error: parsed.error };
  const id = insertQuotation(session.id, parsed.value);
  redirect(`/quotations/${id}`);
}

export async function saveQuotation(id: number, input: QuotationInput) {
  const session = await getSession();
  if (!session) return { error: "請先登入" };
  if (session.role !== "admin") return { error: "只有管理員能修改報價" };
  const parsed = validateQuotation(input);
  if (!parsed.ok) return { error: parsed.error };
  if (!updateQuotation(id, parsed.value)) return { error: "找不到這張報價" };
  redirect(`/quotations/${id}?saved=1`);
}

export async function removeQuotation(id: number) {
  const session = await getSession();
  if (!session || session.role !== "admin") return { error: "只有管理員能刪除報價" };
  deleteQuotation(id);
  redirect("/quotations");
}

function clean(value: FormDataEntryValue | null, max: number) {
  return String(value ?? "").trim().slice(0, max);
}

export async function createUser(formData: FormData) {
  const session = await getSession();
  if (!session || session.role !== "admin") return { error: "只有管理員能新增帳號" };
  const username = clean(formData.get("username"), 32);
  const password = String(formData.get("password") ?? "");
  const displayName = clean(formData.get("displayName"), 40);
  const phone = clean(formData.get("phone"), 40);
  const mobile = clean(formData.get("mobile"), 40);
  if (!/^[A-Za-z0-9._-]{3,32}$/.test(username)) return { error: "帳號請用 3 到 32 碼英文、數字、. _ -" };
  if (password.length < 8 || password.length > 72) return { error: "密碼至少 8 碼" };
  if (!displayName) return { error: "請填姓名" };
  try {
    createSalesUser({ username, password, displayName, phone, mobile });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE")) return { error: "此帳號已存在" };
    throw error;
  }
  redirect("/admin/users");
}
