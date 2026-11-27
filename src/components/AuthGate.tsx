"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useCurrentUser } from "@/lib/user";
import { Button, Card, Field } from "./ui";

/** After the password, ask once per device who this is, so options show who added and liked them. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { user, setLocalName } = useCurrentUser();
  const [value, setValue] = useState("");
  const pathname = usePathname();

  if (pathname === "/login") return <>{children}</>;
  if (user === undefined) return null;
  if (user) return <>{children}</>;

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <Card>
        <h1 className="text-2xl font-bold">Who&apos;s this?</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (value.trim()) setLocalName(value.trim());
          }}
          className="mt-4 flex flex-col gap-3"
        >
          <Field label="Your first name" required autoFocus value={value} onChange={(e) => setValue(e.target.value)} />
          <Button type="submit">Start planning</Button>
          <p className="text-xs text-muted">Shown next to things you add or like.</p>
        </form>
      </Card>
    </div>
  );
}
