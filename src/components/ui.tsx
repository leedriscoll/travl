import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-line bg-surface p-4 ${className}`}>{children}</div>;
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "soft" };
export function Button({ variant = "primary", className = "", ...rest }: BtnProps) {
  const styles = {
    primary: "bg-brand text-brand-ink hover:opacity-90",
    soft: "bg-brand-soft text-brand hover:opacity-90",
    ghost: "text-muted hover:text-ink hover:bg-brand-soft",
  }[variant];
  return (
    <button
      {...rest}
      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Field({ label, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 text-xs font-medium text-muted ${className}`}>
      {label}
      <input
        {...rest}
        className="min-h-10 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-ink outline-none focus:border-brand"
      />
    </label>
  );
}

export function Stars({ rating, count }: { rating?: number; count?: number }) {
  if (rating == null) return null;
  return (
    <span className="whitespace-nowrap text-sm text-muted">
      <span className="text-amber-500">★</span> {rating.toFixed(1)}
      {count != null && <span> ({count.toLocaleString("en-GB")})</span>}
    </span>
  );
}

export function Pill({ children, tone = "brand" }: { children: ReactNode; tone?: "brand" | "good" | "warn" }) {
  const t = { brand: "bg-brand-soft text-brand", good: "bg-good-soft text-good", warn: "bg-warn-soft text-warn" }[tone];
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${t}`}>{children}</span>;
}
