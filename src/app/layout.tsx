import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { siteConfig } from "@/lib/site-config";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: "Shrey Vats — Rust, Backend & Solana Developer",
    template: "%s | Shrey Vats",
  },
  description:
    "Portfolio of Shrey Vats. Building software with Rust, TypeScript, PostgreSQL, and tools from the Solana ecosystem.",
  keywords: [
    "Shrey Vats",
    "shreyvats01",
    "Rust Developer",
    "Solana Developer",
    "Backend Developer",
    "TypeScript",
    "PostgreSQL",
  ],
  authors: [{ name: siteConfig.name, url: siteConfig.socials.github }],
  creator: siteConfig.name,
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    title: "Shrey Vats — Rust, Backend & Solana Developer",
    description:
      "Building software with Rust, TypeScript, and tools from the Solana ecosystem.",
    siteName: "Shrey Vats",
    images: [
      {
        url: "https://github.com/shreyvats01.png",
        width: 1200,
        height: 630,
        alt: "Shrey Vats",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shrey Vats — Rust, Backend & Solana Developer",
    description:
      "Building software with Rust, TypeScript, and tools from the Solana ecosystem.",
    creator: "@shreyvats01",
    images: ["https://github.com/shreyvats01.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f4ef" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0d0b" },
  ],
};

/**
 * Runs before first paint: applies the saved theme, or falls back to the
 * visitor's system preference, so there is never a flash of the wrong theme.
 */
const themeInitScript = `(function(){try{var s=localStorage.getItem('theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;var r=document.documentElement;r.classList.toggle('dark',d);r.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: siteConfig.name,
    url: siteConfig.url,
    image: "https://github.com/shreyvats01.png",
    email: siteConfig.contact.email,
    sameAs: [
      siteConfig.socials.github,
      siteConfig.socials.x,
      siteConfig.socials.linkedin,
    ],
    jobTitle: "Software Developer",
    knowsAbout: [
      "Rust",
      "Solana",
      "Backend Development",
      "PostgreSQL",
      "TypeScript",
      "WebSockets",
    ],
    nationality: {
      "@type": "Country",
      name: "India",
    },
    description: siteConfig.heroIntro,
  };

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="relative flex min-h-full flex-col font-sans text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-full focus:bg-primary focus:px-5 focus:py-2.5 focus:text-sm focus:font-medium focus:text-primary-foreground"
        >
          Skip to main content
        </a>
        <Header />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
      </body>
    </html>
  );
}
