import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import SiteFooter from "../components/site-footer";
import PwaRegister from "../components/pwa-register";

const siteUrl = "https://xelvyqai.live";
const founderName = "Mohammed Rehan";
const brandDescription =
  "XELVYQ AI is an AI-powered workspace for ideas, research, writing and building, founded by Mohammed Rehan.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "XELVYQ AI | Founded by Mohammed Rehan",
    template: "%s | XELVYQ AI",
  },
  description: brandDescription,
  applicationName: "XELVYQ AI",
  appleWebApp: { capable: true, title: "XELVYQ AI", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }], apple: [{ url: "/icon.svg", type: "image/svg+xml" }] },
  category: "technology",
  authors: [{ name: founderName }],
  creator: founderName,
  publisher: "XELVYQ AI",
  keywords: [
    "XELVYQ AI",
    "XELVYQ AI founder",
    "XELVYQ AI owner",
    "Mohammed Rehan",
    "Mohammed Rehan founder",
    "Founder and Owner of XELVYQ AI",
    "XELVYQ",
    "AI workspace",
    "AI assistant",
    "AI for research",
    "AI writing assistant",
    "AI project planning",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "XELVYQ AI",
    title: "XELVYQ AI | Founded by Mohammed Rehan",
    description: brandDescription,
    locale: "en_US",
  },
  twitter: {
    card: "summary",
    title: "XELVYQ AI | Founded by Mohammed Rehan",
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
      logo: siteUrl + "/icon.svg",
      founder: { "@id": siteUrl + "/founder#person" },
    },
    {
      "@type": "Person",
      "@id": siteUrl + "/founder#person",
      name: founderName,
      jobTitle: "Founder & Owner",
      url: siteUrl + "/founder",
      worksFor: { "@id": siteUrl + "/#organization" },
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
      creator: { "@id": siteUrl + "/founder#person" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        {children}
        <SiteFooter />
        <PwaRegister />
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
