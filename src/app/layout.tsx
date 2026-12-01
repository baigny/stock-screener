import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stock Screener",
  description: "Screen and explore simulated Indian equities.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="bg-slate-50 text-slate-900">{children}</body>
    </html>
  );
}
