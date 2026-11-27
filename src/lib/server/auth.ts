// Shared-password login. Works in both the edge middleware and Node routes.
export const COOKIE = "travl_auth";

export function passwordSet() {
  return Boolean(process.env.TRAVL_PASSWORD);
}

/** The cookie value: a hash of the password, so changing the password signs everyone out. */
export async function authToken(): Promise<string> {
  const data = new TextEncoder().encode(`travl:${process.env.TRAVL_PASSWORD ?? ""}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
