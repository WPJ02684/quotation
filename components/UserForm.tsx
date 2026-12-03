"use client";

import { useState, useTransition } from "react";
import { createUser } from "@/lib/actions";

export default function UserForm() {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    startTransition(async () => {
      const result = await createUser(formData);
      if (result?.error) setError(result.error);
      else form.reset();
    });
  }

  return (
    <form className="panel compact" onSubmit={onSubmit}>
      <h2>新增業務帳號</h2>
      {error ? <p className="banner danger">{error}</p> : null}
      <label>
        帳號
        <input name="username" required minLength={3} maxLength={32} autoComplete="off" />
      </label>
      <label>
        密碼
        <input name="password" type="password" required minLength={8} autoComplete="new-password" />
      </label>
      <label>
        姓名
        <input name="displayName" required maxLength={40} placeholder="王小姐" />
      </label>
      <div className="split">
        <label>
          公司電話
          <input name="phone" maxLength={40} placeholder="03-4225970#1020" />
        </label>
        <label>
          手機
          <input name="mobile" maxLength={40} placeholder="0938-219612" />
        </label>
      </div>
      <button type="submit" disabled={pending}>
        {pending ? "建立中…" : "建立帳號"}
      </button>
    </form>
  );
}
