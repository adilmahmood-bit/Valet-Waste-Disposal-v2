"use client";
import { useActionState } from "react";
import { createAdminAccount } from "../actions";

const input = "w-full rounded-xl border border-slate-300 px-4 py-3";
const label = "block text-sm font-semibold";

export default function CreateAccountForm() {
  const [state, action, pending] = useActionState(createAdminAccount, null);
  return (
    <form action={action} className="mt-4 space-y-3">
      <label htmlFor="name" className={label}>Your name</label>
      <input id="name" name="name" required maxLength={80} autoComplete="name" className={input} />
      <label htmlFor="email" className={label}>Email</label>
      <input id="email" name="email" type="email" required autoComplete="username" className={input} />
      <label htmlFor="password" className={label}>Password (at least 10 characters)</label>
      <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" className={input} />
      <label htmlFor="confirm" className={label}>Password again</label>
      <input id="confirm" name="confirm" type="password" required minLength={10} autoComplete="new-password" className={input} />
      <label htmlFor="code" className={label}>Setup code</label>
      <input id="code" name="code" type="password" required autoComplete="off" className={input} />
      {state?.error && <p className="text-sm text-red-600" role="alert">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-full bg-res-teal-dark text-white font-semibold py-3 disabled:opacity-60">
        {pending ? "Creating…" : "Create account"}
      </button>
    </form>
  );
}
