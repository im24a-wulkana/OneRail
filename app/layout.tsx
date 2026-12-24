import type { Metadata } from "next";
import { Instrument_Sans } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import ThemeScript from "@/components/ThemeScript";
import Toaster from "@/components/Toaster";
import SessionProvider from "@/components/SessionProvider";

const instrument = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OneRail",
  description:
    "Search Grailed, Vinted, Poshmark and Mercari Japan in one place — one query, every secondhand rail.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      // Graphite (dark) is the default look; ThemeScript switches to light
      // before paint for anyone who chose it with the toggle.
      data-theme="dark"
      suppressHydrationWarning
      className={instrument.variable}
    >
      <body className="min-h-full">
        <ThemeScript />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-md focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-[var(--accent-contrast)]"
        >
          Skip to content
        </a>
        <SessionProvider>{children}</SessionProvider>
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
