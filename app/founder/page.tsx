import type { Metadata } from "next";

const siteUrl = "https://xelvyqai.live";

export const metadata: Metadata = {
  title: "Founding Team",
  description:
    "Meet the founding team of XELVYQ AI: Mohammed Rehan, Founder, and Simran Fathima, Co-founder.",
  alternates: { canonical: "/founder" },
  openGraph: {
    title: "Founding Team of XELVYQ AI",
    description: "Meet Mohammed Rehan and Simran Fathima, the founding team of XELVYQ AI.",
    url: siteUrl + "/founder",
    type: "website",
  },
};

export default function FounderPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "clamp(28px, 7vw, 88px) 22px", background: "#080910", color: "#f7f7fb" }}>
      <article style={{ maxWidth: 760, margin: "0 auto" }}>
        <a href="/" style={{ color: "#a9a8ff", textDecoration: "none" }}>← Back to XELVYQ AI</a>
        <p style={{ marginTop: 64, color: "#a9a8ff", letterSpacing: ".18em", fontSize: 12, fontWeight: 700 }}>MEET THE FOUNDING TEAM</p>
        <h1 style={{ fontSize: "clamp(42px, 8vw, 72px)", lineHeight: 1.04, margin: "18px 0" }}>The people building XELVYQ AI</h1>
        <p style={{ fontSize: 19, color: "#c8c8d5", lineHeight: 1.6 }}>An independent AI workspace built with curiosity, ambition and a focus on useful technology.</p>
        <div style={{ height: 1, background: "#292a38", margin: "36px 0" }} />
        <section aria-labelledby="rehan-heading">
          <p style={{ color: "#a9a8ff", letterSpacing: ".14em", fontSize: 11, fontWeight: 700 }}>FOUNDER</p>
          <h2 id="rehan-heading" style={{ fontSize: 30, margin: "10px 0" }}>Mohammed Rehan</h2>
          <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>Founder of XELVYQ AI, leading the vision and development of an AI-powered workspace that helps people explore ideas, research topics, write, solve problems and build projects.</p>
        </section>
        <div style={{ height: 1, background: "#292a38", margin: "30px 0" }} />
        <section aria-labelledby="simran-heading">
          <p style={{ color: "#a9a8ff", letterSpacing: ".14em", fontSize: 11, fontWeight: 700 }}>CO-FOUNDER</p>
          <h2 id="simran-heading" style={{ fontSize: 30, margin: "10px 0" }}>Simran Fathima</h2>
          <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>Co-founder of XELVYQ AI, joining the founding team to help shape the company and its future.</p>
        </section>
        <div style={{ height: 1, background: "#292a38", margin: "36px 0" }} />
        <h2 style={{ fontSize: 26 }}>Building XELVYQ AI</h2>
        <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>
          XELVYQ AI is being developed as an independent AI product with a focus on making useful AI tools accessible through one workspace.
        </p>
        <a href="/" style={{ display: "inline-block", marginTop: 24, padding: "13px 18px", borderRadius: 12, background: "#7774ff", color: "#fff", fontWeight: 700, textDecoration: "none" }}>Explore XELVYQ AI</a>
      </article>
    </main>
  );
}
