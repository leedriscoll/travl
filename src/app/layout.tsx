import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { AuthGate } from "@/components/AuthGate";

export const metadata: Metadata = {
  title: "Travl",
  description: "Plan trips together: compare flights, stays and things to do.",
  appleWebApp: { capable: true, title: "Travl", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0f6b6b",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="min-h-dvh antialiased">
        <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-4xl items-center justify-between px-4">
            <Link href="/" className="text-xl font-extrabold tracking-tight text-brand">
              travl<span className="text-ink">.</span>
            </Link>
            <span className="text-xs text-muted">Plan it together</span>
          </div>
        </header>
        <main className="mx-auto max-w-4xl px-4 pb-28 pt-4">
          <AuthGate>{children}</AuthGate>
        </main>
      </body>
    </html>
  );
}
