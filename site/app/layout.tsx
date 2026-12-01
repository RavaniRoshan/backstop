import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter-tight";
import "@fontsource-variable/geist-mono";
import "lenis/dist/lenis.css";
import "./globals.css";
import "@/src/scenes/scenes.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://ravaniroshan.github.io/backstop/";

const description =
  "Hard token and dollar budgets, circuit breaking, priority admission and a spend ledger for OpenAI and Anthropic SDK clients. Enforced in-process with one wrap call.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Backstop — Hard limits for AI agents",
    template: "%s — Backstop",
  },
  description,
  applicationName: "Backstop",
  openGraph: {
    type: "website",
    siteName: "Backstop",
    title: "Backstop — Hard limits for AI agents",
    description,
    images: [
      {
        url: "assets/og.jpg",
        width: 1200,
        height: 630,
        alt: "Backstop — hard limits for AI agents over a violet moonscape",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Backstop — Hard limits for AI agents",
    description,
    images: ["assets/og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0d" },
  ],
};

const themeScript = `(function(){try{var k="backstop-theme";var m=localStorage.getItem(k);if(m!=="light"&&m!=="dark"){m="system";}var d=m==="dark"||(m==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.setAttribute("data-theme",d?"dark":"light");r.setAttribute("data-theme-mode",m);}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {children}
      </body>
    </html>
  );
}
