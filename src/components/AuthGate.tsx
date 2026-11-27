"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useCurrentUser } from "@/lib/user";
import { Field, Photo } from "./ui";

/** After the password, ask once per device who this is, so stays, shortlists and favourites show a name. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, setLocalName } = useCurrentUser();
  const [value, setValue] = useState("");
  const pathname = usePathname();

  if (pathname === "/login") return <>{children}</>;
  if (user === undefined) return null;
  if (user) return <>{children}</>;

  return (
    <Welcome title="Who's this?" sub="Plan it together">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (value.trim()) setLocalName(value.trim());
        }}
        className="form"
      >
        <Field label="Your first name" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="btn" type="submit">Start planning</button>
        <p className="muted">Shown next to the stays you add and the trip you pick as your favourite.</p>
      </form>
    </Welcome>
  );
}

/** Full-screen picture with a small white sheet: used for sign-in and the name step. */
export function Welcome({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <div className="app" style={{ maxWidth: 480, margin: "0 auto" }}>
      <div className="hero tall" style={{ borderRadius: 0 }}>
        <Photo kind="faro" className="ph" />
        <div className="hc">
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
      </div>
      <div className="sheet" style={{ padding: "22px 18px", marginTop: -22, borderRadius: "22px 22px 0 0" }}>
        {children}
      </div>
    </div>
  );
}
