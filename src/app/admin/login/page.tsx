"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function submit() {
    setLoading(true);
    setErr("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setLoading(false);
    if (res.ok) {
      router.push("/admin");
      router.refresh();
    } else {
      setErr("Неверный пароль");
    }
  }

  return (
    <main className="min-h-screen blueprint flex items-center justify-center px-4">
      <div className="card p-8 w-full max-w-sm">
        <div className="font-display font-bold text-lg mb-1">
          Coworking <span className="text-cobalt">TEAM</span>
        </div>
        <div className="text-sm text-muted mb-6">Вход для администратора</div>
        <input
          type="password"
          placeholder="Пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
        />
        {err && <div className="text-coral text-sm mt-2 font-semibold">{err}</div>}
        <button onClick={submit} disabled={loading} className="btn btn-primary w-full mt-4">
          {loading ? "Проверяю…" : "Войти"}
        </button>
        <a href="/" className="block text-center text-xs text-muted mt-4 hover:text-cobalt">
          ← на страницу бронирования
        </a>
      </div>
    </main>
  );
}
