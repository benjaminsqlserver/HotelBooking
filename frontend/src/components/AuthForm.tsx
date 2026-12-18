"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/lib/auth";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const { login, register } = useAuth();
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next");
  const [f, setF] = useState({ username: "", email: "", password: "", first_name: "", last_name: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      const u = mode === "login" ? await login(f.username, f.password) : await register(f);
      router.push(next && next.startsWith("/") ? next : u.is_staff ? "/admin" : "/hotels");
    } catch (err) {
      setError(mode === "login" ? "Incorrect username or password." : (err as Error).message);
      setBusy(false);
    }
  };
  const input = "mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20";
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <form onSubmit={submit} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        {mode === "register" && (
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm font-medium text-slate-700">First name<input required className={input} value={f.first_name} onChange={set("first_name")} /></label>
            <label className="text-sm font-medium text-slate-700">Last name<input required className={input} value={f.last_name} onChange={set("last_name")} /></label>
          </div>
        )}
        <label className="block text-sm font-medium text-slate-700">Username<input required autoComplete="username" className={input} value={f.username} onChange={set("username")} /></label>
        {mode === "register" && <label className="block text-sm font-medium text-slate-700">Email<input required type="email" className={input} value={f.email} onChange={set("email")} /></label>}
        <label className="block text-sm font-medium text-slate-700">Password
          <input required type="password" minLength={mode === "register" ? 8 : undefined} autoComplete={mode === "login" ? "current-password" : "new-password"} className={input} value={f.password} onChange={set("password")} />
        </label>
        {error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-xl bg-teal-600 py-3 font-semibold text-white hover:bg-teal-700 disabled:bg-slate-300">
          {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
        </button>
        <p className="text-center text-sm text-slate-600">
          {mode === "login"
            ? <>New to StayScape? <Link className="font-semibold text-teal-700" href={`/register${q}`}>Create an account</Link></>
            : <>Already have an account? <Link className="font-semibold text-teal-700" href={`/login${q}`}>Sign in</Link></>}
        </p>
        {mode === "login" && <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Demo logins — traveller: <code>demo / demo12345</code> · admin: <code>admin / admin12345</code></p>}
      </form>
    </div>
  );
}
