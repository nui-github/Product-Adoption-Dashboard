import type { Metadata } from "next";
import { IBM_Plex_Sans_Thai } from "next/font/google";
import { cookies } from "next/headers";
import { Providers } from "@/components/app/providers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALES, type Locale } from "@/lib/i18n/dictionaries";
import { APPEARANCE_INIT_SCRIPT } from "@/lib/theme/init-script";
import "./globals.css";

// Brand typeface (Brand CI 2025). Covers Thai and Latin.
const plex = IBM_Plex_Sans_Thai({
  variable: "--font-plex",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Ai-BOX · Product Adoption Dashboard",
  description: "Product adoption dashboards for management reviews.",
  icons: { icon: "/brand/icon.svg" },
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const stored = (await cookies()).get(LOCALE_COOKIE)?.value as Locale | undefined;
  const locale = stored && LOCALES.includes(stored) ? stored : DEFAULT_LOCALE;

  return (
    <html lang={locale} className={plex.variable} suppressHydrationWarning>
      <head>
        {/* Static script (no user content): applies the saved accent, effect strength and background before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: APPEARANCE_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Providers locale={locale}>{children}</Providers>
      </body>
    </html>
  );
}
