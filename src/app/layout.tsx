import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/lib/app-context";
import { AppHeader } from "@/components/app-header";

export const metadata: Metadata = {
  title: "Kebab Club — zamów bez kolejki",
  description: "Zamów kebab przez QR, zapłać przy kasie i odbierz bez czekania.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pl"><body><AppProvider><div className="no-print"><AppHeader /></div>{children}</AppProvider></body></html>;
}
