import Link from "next/link";
import { logout } from "@/lib/actions";
import type { SessionUser } from "@/lib/session";

export default function AppHeader({ user }: { user: SessionUser }) {
  return (
    <header className="topbar">
      <Link href="/quotations" className="brand">
        <img src="/logo.png" alt="" />
        <span>報價單</span>
      </Link>
      <nav>
        <Link href="/quotations">全部報價</Link>
        <Link href="/quotations/new">新增報價</Link>
        {user.role === "admin" ? <Link href="/admin/users">帳號</Link> : null}
      </nav>
      <div className="who">
        <span>
          {user.displayName}
          {user.role === "admin" ? " · 管理員" : ""}
        </span>
        <form action={logout}>
          <button type="submit" className="ghost">
            登出
          </button>
        </form>
      </div>
    </header>
  );
}
