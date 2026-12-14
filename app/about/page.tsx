import type { Metadata } from "next";

const siteUrl = "https://xelvyqai.live";

export const metadata: Metadata = {
  title: "About XELVYQ AI",
  description: "Discover the vision behind XELVYQ AI, an AI workspace for ideas, research, answers and creativity.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About XELVYQ AI",
    description: "An AI workspace built to help people think bigger, create freely and turn ideas into possibilities.",
    url: siteUrl + "/about",
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <main style={{ minHeight: "100vh", padding: "clamp(28px, 7vw, 88px) 22px", background: "#080910", color: "#f7f7fb" }}>
      <article style={{ maxWidth: 760, margin: "0 auto" }}>
        <a href="/" style={{ color: "#a9a8ff", textDecoration: "none" }}>← Back to XELVYQ AI</a>
        <p style={{ marginTop: 64, color: "#a9a8ff", letterSpacing: ".18em", fontSize: 12, fontWeight: 700 }}>ABOUT THE COMPANY</p>
        <h1 style={{ fontSize: "clamp(42px, 8vw, 72px)", lineHeight: 1.04, margin: "18px 0" }}>Think beyond. Build what’s next.</h1>
        <p style={{ fontSize: 19, color: "#c8c8d5", lineHeight: 1.7 }}>
          XELVYQ AI is built on a simple belief: the future of technology should empower everyone to think bigger, create freely and turn ideas into possibilities.
        </p>
        <div style={{ height: 1, background: "#292a38", margin: "36px 0" }} />
        <section aria-labelledby="our-purpose">
          <p style={{ color: "#a9a8ff", letterSpacing: ".14em", fontSize: 11, fontWeight: 700 }}>OUR PURPOSE</p>
          <h2 id="our-purpose" style={{ fontSize: 30, margin: "10px 0" }}>More possibility in one workspace.</h2>
          <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>
            We bring intelligent AI experiences together in one workspace, helping people explore ideas, find answers, research, write and create. Our goal is to make useful AI tools feel approachable and help people move from a first thought to a meaningful next step.
          </p>
        </section>
        <div style={{ height: 1, background: "#292a38", margin: "36px 0" }} />
        <section aria-labelledby="our-vision">
          <p style={{ color: "#a9a8ff", letterSpacing: ".14em", fontSize: 11, fontWeight: 700 }}>OUR VISION</p>
          <h2 id="our-vision" style={{ fontSize: 30, margin: "10px 0" }}>Technology that opens doors.</h2>
          <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>
            We believe intelligence should expand human potential—not limit it. We’re working towards a future where technology makes knowledge more accessible, creativity more powerful and new possibilities easier to explore.
          </p>
        </section>
        <div style={{ height: 1, background: "#292a38", margin: "36px 0" }} />
        <p style={{ color: "#c8c8d5", fontSize: 17, lineHeight: 1.8 }}>
          XELVYQ AI is at the beginning of its journey. We’re learning, improving and building with the people who choose to explore with us. The future is what we build next.
        </p>
        <a href="/" style={{ display: "inline-block", marginTop: 24, padding: "13px 18px", borderRadius: 12, background: "#7774ff", color: "#fff", fontWeight: 700, textDecoration: "none" }}>Explore XELVYQ AI</a>
      </article>
    </main>
  );
}
