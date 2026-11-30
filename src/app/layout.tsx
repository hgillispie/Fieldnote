import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";
import { Fraunces, Instrument_Sans, Inter } from "next/font/google";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { LocaleHtmlSync } from "@/components/LocaleHtmlSync";
import { ACTIVE_BRAND } from "@/lib/brands";
import "./globals.css";

const display = Instrument_Sans({
  variable: "--font-display",
  subsets: ["latin"],
});

const body = Inter({
  variable: "--font-body",
  subsets: ["latin"],
});

// Kestrel's display face. Declared for every brand (next/font calls must be
// static) but not preloaded, so brands that don't reference --font-serif never
// download it.
const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  preload: false,
});

export const metadata: Metadata = {
  title: `${ACTIVE_BRAND.name} — ${ACTIVE_BRAND.tagline}`,
  description: ACTIVE_BRAND.description,
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      lang="en"
      data-brand={ACTIVE_BRAND.id}
      className={`${display.variable} ${body.variable} ${serif.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-surface text-ink">
        {/* `?locale=` demo switching sets html lang/dir client-side — a root
            layout can't read `searchParams` itself. See LocaleHtmlSync. */}
        <Suspense fallback={null}>
          <LocaleHtmlSync />
        </Suspense>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}
