import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/ThemeProvider";
import { cn } from "@/lib/utils";
import "./globals.css";

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-sans",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "GeckoChart — Onchain & Crypto Data Visualizations",
    template: "%s · GeckoChart",
  },
  description:
    "Create, customize, and embed live cryptocurrency, Solana DEX, and onchain market visualizations powered by CoinGecko.",
  openGraph: {
    title: "GeckoChart — Onchain & Crypto Data Visualizations",
    description:
      "Create, customize, and embed live cryptocurrency, Solana DEX, and onchain market visualizations powered by CoinGecko.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "GeckoChart — Onchain & Crypto Data Visualizations",
    description:
      "Create, customize, and embed live cryptocurrency, Solana DEX, and onchain market visualizations.",
  },
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('geckochart-theme');
    if (stored === 'light') {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(
        "dark",
        "h-full",
        "antialiased",
        geistMono.variable,
        "font-sans",
        geistSans.variable
      )}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-dvh flex flex-col bg-background text-foreground selection:bg-primary/20 selection:text-foreground">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:border focus:border-ring focus:bg-card focus:px-3.5 focus:py-2 focus:text-xs focus:font-medium focus:text-foreground focus:shadow-lg"
        >
          Skip to content
        </a>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
