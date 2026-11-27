"use client";

import { useState } from "react";
import { Button, Card, Field } from "@/components/ui";

export default function Login() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    setBusy(false);
    if (res.ok) window.location.href = "/";
    else setError((await res.json()).error ?? "Something went wrong.");
  }

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <Card>
        <h1 className="text-2xl font-bold">Welcome to Travl</h1>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3">
          <Field label="Password" type="password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Sign in"}</Button>
          <p className="text-xs text-muted">You&apos;ll stay signed in on this device.</p>
        </form>
      </Card>
    </div>
  );
}
