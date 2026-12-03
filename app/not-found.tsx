import Link from "next/link";

export default function NotFound() {
  return (
    <main className="login-page">
      <div className="login-card">
        <h1>找不到頁面</h1>
        <p>
          <Link href="/quotations">回報價列表</Link>
        </p>
      </div>
    </main>
  );
}
