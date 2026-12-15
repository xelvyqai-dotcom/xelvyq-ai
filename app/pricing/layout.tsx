import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Plans and Pricing",
  description: "Compare XELVYQ AI Free, Pro and Ultra plans, review monthly features and choose the workspace access that suits your needs.",
  alternates: { canonical: "/pricing" },
  openGraph: { title: "XELVYQ AI Plans and Pricing", description: "Compare Free, Pro and Ultra membership plans.", url: "https://www.xelvyqai.live/pricing", type: "website" },
};

export default function PricingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
