import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./future-mode.css";
import "./workspace-polish.css";
import "./workspace-reference.css";
import SiteFooter from "../components/site-footer";
import BrandIntro from "../components/brand-intro";

const siteUrl = "https://www.xelvyqai.live";
const brandTitle = "XELVYQ AI : THINK BEYOND.";
const brandDescription =
  "XELVYQ AI is an AI-powered workspace for ideas, research, writing and building.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: brandTitle,
    template: "%s | XELVYQ AI",
  },
  description: brandDescription,
  applicationName: "XELVYQ AI",
  icons: {
    icon: [{ url: "/favicon.svg", type: "image/svg+xml" }],
    shortcut: ["/favicon.svg"],
  },
  category: "technology",
  publisher: "XELVYQ AI",
  keywords: [
    "XELVYQ AI",
    "XELVYQ",
    "AI workspace",
    "AI assistant",
    "AI for research",
    "AI writing assistant",
    "AI project planning",
    "AI creative studio",
    "AI video tools",
  ],
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "XELVYQ AI",
    title: brandTitle,
    description: brandDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: brandTitle,
    description: brandDescription,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": siteUrl + "/#organization",
      name: "XELVYQ AI",
      url: siteUrl,
      logo: siteUrl + "/favicon.svg",
    },
    {
      "@type": "WebSite",
      "@id": siteUrl + "/#website",
      name: "XELVYQ AI",
      url: siteUrl,
      description: brandDescription,
      publisher: { "@id": siteUrl + "/#organization" },
      inLanguage: "en",
    },
    {
      "@type": "SoftwareApplication",
      name: "XELVYQ AI",
      url: siteUrl,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      description: brandDescription,
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <BrandIntro />
        {children}
        <SiteFooter />
        <Script
          id="xelvyq-ai-structured-data"
          type="application/ld+json"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </body>
    </html>
  );
}
