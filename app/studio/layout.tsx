import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Creative Studio and AI Director",
  description: "Plan multi-shot videos with AI Director, generate images and video clips, and assemble edits in the XELVYQ AI Creative Studio.",
  alternates: { canonical: "/studio" },
  openGraph: { title: "XELVYQ AI Creative Studio", description: "AI Director, image generation, video creation and browser-based film editing.", url: "https://www.xelvyqai.live/studio", type: "website" },
};

export default function StudioLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
