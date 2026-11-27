"use client";

import { useEffect, useState } from "react";

const NAME_KEY = "travl:name";

/** Who is using this device: a first name typed once, used for "added by" and likes. */
export function useCurrentUser() {
  const [user, setUser] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    try {
      setUser(localStorage.getItem(NAME_KEY));
    } catch {
      setUser(null);
    }
  }, []);
  const setLocalName = (name: string) => {
    try {
      localStorage.setItem(NAME_KEY, name);
    } catch {}
    setUser(name);
  };
  return { user, setLocalName };
}

export function displayName(user?: string) {
  if (!user) return "";
  return user.charAt(0).toUpperCase() + user.slice(1);
}
