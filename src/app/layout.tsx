import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { AuthGate } from "@/components/AuthGate";

// Plus Jakarta Sans (SIL Open Font License), served from the app itself so builds never depend on Google Fonts.
const jakarta = localFont({ src: "./fonts/PlusJakartaSans-latin.woff2", weight: "400 800", variable: "--font-jakarta", display: "swap" });

export const metadata: Metadata = {
  title: "Travl",
  description: "Plan trips together: the whole trip's cost, flights and stays side by side.",
  appleWebApp: { capable: true, title: "Travl", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={jakarta.variable}>
      <body>
        <AuthGate>{children}</AuthGate>
      </body>
    </html>
  );
}
