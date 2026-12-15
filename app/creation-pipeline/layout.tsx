import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Video Creation Pipeline",
  description: "Move from creative brief to story, visual references, video production, editing and saved projects with the XELVYQ AI creation pipeline.",
  alternates: { canonical: "/creation-pipeline" },
  openGraph: { title: "XELVYQ AI Creation Pipeline", description: "A guided workflow from concept and story to video production and final edit.", url: "https://www.xelvyqai.live/creation-pipeline", type: "website" },
};

export default function CreationPipelineLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
