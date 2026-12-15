import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "AI Workflow Builder",
  description: "Turn a goal into a sequence of AI-assisted tasks with XELVYQ FLOW, carrying context between steps and keeping approval in your hands.",
  alternates: { canonical: "/flow" },
  openGraph: { title: "XELVYQ FLOW | AI Workflow Builder", description: "Plan and coordinate multi-step AI work in one guided workflow.", url: "https://www.xelvyqai.live/flow", type: "website" },
};

export default function FlowLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
