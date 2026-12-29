import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import type { ReactNode } from "react";
import "./globals.css";

const jakarta = localFont({
  src: "../fonts/PlusJakartaSans.woff2",
  variable: "--font-jakarta",
  display: "swap",
  weight: "200 800",
});

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "MyOder — Your Shopping, Your Way.", template: "%s | MyOder" },
  description:
    "MyOder — trending gadgets, home essentials and accessories delivered across the USA. Secure manual payment, tracked shipping. Your Shopping, Your Way.",
  applicationName: "MyOder",
};

export const viewport: Viewport = { themeColor: "#0b1f3a" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={jakarta.variable}>
      <body className="bg-sand font-sans text-ink antialiased">{children}</body>
    </html>
  );
}
