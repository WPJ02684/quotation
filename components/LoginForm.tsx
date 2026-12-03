"use client";

import { useState, useTransition } from "react";
import { login } from "@/lib/actions";

export default function LoginForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      const result = await login(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <form className="login-card" onSubmit={onSubmit}>
      <img src="/logo.png" alt="建言人力派遣" />
      <h1>報價單</h1>
      <p>建言人力派遣</p>
      {error ? <p className="banner danger">{error}</p> : null}
      <label>
        帳號
        <input name="username" autoComplete="username" required />
      </label>
      <label>
        密碼
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      <button type="submit" disabled={pending}>
        {pending ? "登入中…" : "登入"}
      </button>
    </form>
  );
}
