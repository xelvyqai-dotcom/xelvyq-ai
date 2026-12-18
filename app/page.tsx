import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "XELVYQ AI | AI Chat, Creative Studio & Video Tools",
  description: "Open your XELVYQ AI workspace to chat, create and build.",
  alternates: { canonical: "/" },
};

export default function Home() {
  // The brand intro is rendered by the root layout. After it finishes,
  // the root route should take visitors straight into the AI workspace.
  redirect("/workspace");
}
