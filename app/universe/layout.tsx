import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Creative Universe and Idea Starters",
  description: "Explore creative prompts, visual experiments and story challenges to start original projects with XELVYQ AI.",
  alternates: { canonical: "/universe" },
  openGraph: { title: "XELVYQ AI Creative Universe", description: "Creative starters, visual experiments and story challenges.", url: "https://www.xelvyqai.live/universe", type: "website" },
};

export default function UniverseLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
