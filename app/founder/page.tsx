import type { Metadata } from "next";

const siteUrl = "https://xelvyqai.live";

export const metadata: Metadata = {
  title: "Founder & Owner",
  description:
    "Mohammed Rehan is the founder and owner of XELVYQ AI, an AI-powered workspace for ideas, research, writing and building.",
  alternates: { canonical: "/founder" },
  openGraph: {
    title: "Mohammed Rehan — Founder & Owner of XELVYQ AI",
    description: "Meet Mohammed Rehan, founder and owner of XELVYQ AI.",
    url: siteUrl + "/founder",
    type: "profile",
  },
};

export default function FounderPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "clamp(28px, 7vw, 88px) 22px", background: "#080910", color: "#f7f7fb" }}>
      <article style={{ maxWidth: 760, margin: "0 auto" }}>
        <a href="/" style={{ color: "#a9a8ff", textDecoration: "none" }}>← Back to XELVYQ AI</a>
        <p style={{ marginTop: 64, color: "#a9a8ff", letterSpacing: ".18em", fontSize: 12, fontWeight: 700 }}>ABOUT THE FOUNDER</p>
        <h1 style={{ fontSize: "clamp(42px, 8vw, 72px)", lineHeight: 1.04, margin: "18px 0" }}>Mohammed Rehan</h1>
        <p style={{ fontSize: 21, color: "#c8c8d5", lineHeight: 1.6 }}>Founder &amp; Owner of XELVYQ AI</p>
        <div style={{ height: 1, background: "#292a38", margin: "36px 0" }} />
        <h2 style={{ fontSize: 26 }}>Building XELVYQ AI</h2>
        <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>
          Mohammed Rehan is the founder and owner of XELVYQ AI, an AI-powered
          workspace created to help people explore ideas, research topics, write,
          solve problems and build projects.
        </p>
        <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>
          XELVYQ AI is being developed as an independent AI product with a
          focus on making useful AI tools accessible through one workspace.
        </p>
        <a href="/" style={{ display: "inline-block", marginTop: 24, padding: "13px 18px", borderRadius: 12, background: "#7774ff", color: "#fff", fontWeight: 700, textDecoration: "none" }}>Explore XELVYQ AI</a>
      </article>
    </main>
  );
}
