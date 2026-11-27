"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { scene } from "@/lib/scene";

/**
 * A picture slot. The drawn scene is always underneath; a real photo fades in on top when it loads
 * (a Google Places photo via /api/photo, or a stay's own image).
 */
export function Photo({
  kind,
  q,
  name,
  src,
  w = 1000,
  className = "",
}: {
  kind: string;
  q?: string;
  name?: string;
  src?: string;
  w?: number;
  className?: string;
}) {
  const url = src || (name ? `/api/photo?name=${encodeURIComponent(name)}&w=${w}` : q ? `/api/photo?q=${encodeURIComponent(q)}&w=${w}` : "");
  const [state, setState] = useState<"wait" | "on" | "off">("wait");
  const img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    setState("wait");
    const el = img.current;
    if (el?.complete) setState(el.naturalWidth ? "on" : "off");
  }, [url]);
  return (
    <div className={`ph ${className}`}>
      <div className="sc" dangerouslySetInnerHTML={{ __html: scene(kind) }} />
      {url && state !== "off" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={img}
          src={url}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className={state === "on" ? "on" : ""}
          onLoad={() => setState("on")}
          onError={() => setState("off")}
        />
      )}
    </div>
  );
}

const AV_COLOURS = ["", "c1", "c2"];
export function avatarClass(name: string) {
  let h = 0;
  for (const c of name.toLowerCase()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AV_COLOURS[h % AV_COLOURS.length];
}
export function Avatar({ name }: { name: string }) {
  return (
    <span className={`av ${avatarClass(name)}`} title={name}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

const ICONS: Record<string, ReactNode> = {
  flights: <path d="M2 16l20-8-6 14-4-6-10 0z" />,
  stays: (
    <>
      <path d="M3 11l9-7 9 7v9H3z" />
      <path d="M9 20v-6h6v6" />
    </>
  ),
  combos: (
    <>
      <rect x="3" y="5" width="18" height="5" rx="2" />
      <rect x="3" y="14" width="12" height="5" rx="2" />
    </>
  ),
  shortlist: <path d="M12 20s-8-5-8-11a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z" />,
  explore: (
    <>
      <circle cx="12" cy="10" r="3" />
      <path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z" />
    </>
  ),
  start: <path d="M12 5v14M5 12h14" />,
  trips: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 012-2h4a2 2 0 012 2v2" />
    </>
  ),
};
export function Icon({ k }: { k: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {ICONS[k]}
    </svg>
  );
}

export function Field({ label, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={`f ${className}`}>
      {label}
      <input {...rest} />
    </label>
  );
}

export function Stars({ rating, count }: { rating?: number; count?: number }) {
  if (rating == null) return null;
  return (
    <span className="whitespace-nowrap">
      ★ {rating.toFixed(1)}
      {count != null && <span> ({count.toLocaleString("en-GB")})</span>}
    </span>
  );
}

/** Page frame: top bar on laptop, optional sidebar, and the phone's bottom tab bar. */
export function Shell({ people = [], side, nav, children }: { people?: string[]; side?: ReactNode; nav?: ReactNode; children: ReactNode }) {
  return (
    <div className="app">
      <div className="ahead">
        <Link href="/" className="mark">
          travl<i>.</i>
        </Link>
        <People names={people} />
      </div>
      <div className="body">
        {side && <nav className="side">{side}</nav>}
        <main className={`main ${side ? "" : "solo"}`}>{children}</main>
      </div>
      {nav && <nav className="nav">{nav}</nav>}
    </div>
  );
}

export function People({ names }: { names: string[] }) {
  return (
    <div className="who">
      {names.slice(0, 4).map((n) => (
        <Avatar key={n} name={n} />
      ))}
    </div>
  );
}
