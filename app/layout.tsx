import "./globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "Smart Trash Bin Dashboard",
  description: "Real-time IoT monitoring for smart trash bin system",
};

export const viewport = {
  themeColor: "#0f172a",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen antialiased font-sans bg-slate-950 text-white">
        {children}
      </body>
    </html>
  );
}
