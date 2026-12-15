import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Digital Member Identity Card",
  description: "Explore the XELVYQ AI digital member-card concept, including account-based identity features and cross-platform NFC link support.",
  alternates: { canonical: "/identity-card" },
  openGraph: { title: "XELVYQ AI Digital Member Card", description: "An account-based digital membership card concept, not government-issued identification.", url: "https://www.xelvyqai.live/identity-card", type: "website" },
};

export default function IdentityCardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
