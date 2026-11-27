"use client";

import { useState } from "react";
import { Welcome } from "@/components/AuthGate";
import { Field } from "@/components/ui";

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
    <Welcome title="travl." sub="Plan it together">
      <form onSubmit={submit} className="form">
        <Field label="Password" type="password" required autoFocus value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        {error && <p className="err">{error}</p>}
        <button className="btn" type="submit" disabled={busy}>{busy ? "Checking…" : "Sign in"}</button>
        <p className="muted">You&apos;ll stay signed in on this device.</p>
      </form>
    </Welcome>
  );
}
