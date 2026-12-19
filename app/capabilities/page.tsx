import type { Metadata } from "next";

const siteUrl = "https://www.xelvyqai.live";
const pageUrl = siteUrl + "/capabilities";
const description =
  "Explore XELVYQ AI capabilities: AI chat, research, writing, file and image tools, AI creative workflows, image and video creation, and AI Director planning.";

export const metadata: Metadata = {
  title: "What XELVYQ AI Can Do | AI Chat, Research & Creative Studio",
  description,
  alternates: { canonical: "/capabilities" },
  keywords: [
    "XELVYQ AI capabilities",
    "what can XELVYQ AI do",
    "XELVYQ AI assistant",
    "AI chat and research",
    "AI creative studio",
    "AI image and video creation",
    "AI Director",
  ],
  openGraph: {
    type: "website",
    url: pageUrl,
    siteName: "XELVYQ AI",
    title: "What XELVYQ AI Can Do",
    description,
  },
  twitter: {
    card: "summary",
    title: "What XELVYQ AI Can Do | XELVYQ AI",
    description,
  },
};

const capabilities = [
  {
    number: "01",
    title: "AI Chat & Answers",
    text: "Ask questions, explore ideas, get explanations, brainstorm, and work through everyday tasks in an AI chat workspace.",
    status: "Workspace feature",
  },
  {
    number: "02",
    title: "Research & Information",
    text: "Explore topics and work with web-grounded information where supported by the connected AI provider and search configuration.",
    status: "Provider-dependent",
  },
  {
    number: "03",
    title: "Writing & Planning",
    text: "Draft, rewrite, summarize, organize thoughts, plan projects, and turn early ideas into clearer next steps.",
    status: "Workspace feature",
  },
  {
    number: "04",
    title: "Files, Images & Voice",
    text: "Bring supported documents and images into your workflow, and use camera or voice input where your device and browser allow it.",
    status: "Device and format dependent",
  },
  {
    number: "05",
    title: "Creative Studio",
    text: "Explore creative workflows for developing visual concepts and working with image and video creation tools.",
    status: "Provider and availability dependent",
  },
  {
    number: "06",
    title: "AI Director & Film Workflows",
    text: "Shape a creative brief into concepts, scripts, scenes, and shot plans, then continue into the connected production and editing workflow.",
    status: "Developing workflow",
  },
];

const structuredData = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  name: "What XELVYQ AI Can Do",
  url: pageUrl,
  description,
  isPartOf: { "@type": "WebSite", name: "XELVYQ AI", url: siteUrl },
  about: {
    "@type": "SoftwareApplication",
    name: "XELVYQ AI",
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web",
    url: siteUrl,
    description:
      "An AI workspace for chat, research, writing, file-based workflows and creative production tools.",
  },
};

export default function CapabilitiesPage() {
  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(28px, 7vw, 88px) 22px" }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <article style={{ maxWidth: 980, margin: "0 auto" }}>
        <a href="/" style={{ color: "#b7b5ff", textDecoration: "none" }}>← Back to XELVYQ AI</a>
        <header style={{ padding: "64px 0 42px" }}>
          <p style={{ color: "#aaa7ff", letterSpacing: ".2em", fontSize: 12, fontWeight: 700 }}>EXPLORE THE PLATFORM</p>
          <h1 style={{ fontSize: "clamp(42px, 8vw, 76px)", lineHeight: 1.02, letterSpacing: "-.045em", margin: "18px 0" }}>
            What can XELVYQ AI do?
          </h1>
          <p style={{ maxWidth: 760, color: "#c9c9d5", fontSize: "clamp(18px, 2.5vw, 22px)", lineHeight: 1.7 }}>
            One AI workspace for exploring ideas, finding answers, writing, and developing creative projects—from the first thought to the next step.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 28 }}>
            <a href="/workspace" style={{ background: "#7774ff", color: "#fff", padding: "13px 19px", borderRadius: 12, fontWeight: 700, textDecoration: "none" }}>Open AI workspace ↗</a>
            <a href="/studio" style={{ border: "1px solid #454555", color: "#f7f7fb", padding: "13px 19px", borderRadius: 12, fontWeight: 650, textDecoration: "none" }}>Explore Creative Studio</a>
          </div>
        </header>

        <section aria-labelledby="how-it-works" style={{ borderTop: "1px solid #292a38", paddingTop: 34 }}>
          <p style={{ color: "#aaa7ff", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>HOW IT WORKS & MAIN MODES</p>
          <h2 id="how-it-works" style={{ fontSize: "clamp(28px, 4vw, 40px)", margin: "12px 0 26px" }}>Move from a question to a creation.</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 285px), 1fr))", gap: 14 }}>
            {capabilities.map((item) => (
              <section key={item.number} style={{ border: "1px solid #303140", borderRadius: 18, padding: 22, background: "linear-gradient(145deg, #11121d, #0b0c13)" }}>
                <p style={{ color: "#9995ff", fontSize: 12, letterSpacing: ".14em", fontWeight: 700 }}>{item.number} / XELVYQ AI</p>
                <h3 style={{ fontSize: 22, margin: "12px 0 9px" }}>{item.title}</h3>
                <p style={{ color: "#c4c4d0", lineHeight: 1.75, margin: 0 }}>{item.text}</p>
                <p style={{ color: "#9995ff", fontSize: 12, margin: "17px 0 0" }}>{item.status}</p>
              </section>
            ))}
          </div>
        </section>

        <section aria-labelledby="what-you-can-do" style={{ borderTop: "1px solid #292a38", marginTop: 44, paddingTop: 34 }}>
          <p style={{ color: "#aaa7ff", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>WHAT YOU CAN DO</p>
          <h2 id="what-you-can-do" style={{ fontSize: "clamp(28px, 4vw, 40px)", margin: "12px 0 20px" }}>A growing set of AI tools.</h2>
          <ul style={{ color: "#d0d0da", fontSize: 17, lineHeight: 2, paddingLeft: 23 }}>
            <li>Ask questions and get AI-generated explanations.</li>
            <li>Draft, improve, and organize written content.</li>
            <li>Explore research and web-grounded answers where supported.</li>
            <li>Work with supported document and image uploads.</li>
            <li>Explore image and video creation through connected providers.</li>
            <li>Develop creative briefs, scripts, scenes, and shot plans.</li>
            <li>Continue creative work through the available studio and editing experiences.</li>
          </ul>
        </section>

        <section aria-labelledby="technology" style={{ borderTop: "1px solid #292a38", marginTop: 44, paddingTop: 34 }}>
          <p style={{ color: "#aaa7ff", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>OUR TECHNOLOGY APPROACH</p>
          <h2 id="technology" style={{ fontSize: "clamp(28px, 4vw, 40px)", margin: "12px 0" }}>Connected intelligence. A platform built to evolve.</h2>
          <p style={{ color: "#c4c4d0", fontSize: 17, lineHeight: 1.8, maxWidth: 820 }}>
            XELVYQ AI currently integrates third-party AI services for supported experiences. Model availability and capabilities can vary by provider, plan, region, and service status. XELVYQ AI does not claim to operate its own foundation model at this time. The long-term direction is to develop more of its own orchestration, creative infrastructure, and proprietary AI technology as the platform grows.
          </p>
        </section>

        <section style={{ marginTop: 48, border: "1px solid #39384f", borderRadius: 20, padding: "clamp(22px, 5vw, 38px)", background: "radial-gradient(ellipse at top right, #252044 0%, #11121c 55%, #0b0c13 100%)" }}>
          <h2 style={{ fontSize: 30, margin: "0 0 12px" }}>Explore what you can build next.</h2>
          <p style={{ color: "#c4c4d0", lineHeight: 1.7 }}>Open the XELVYQ AI workspace or explore the creative tools and workflows.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 18, marginTop: 20 }}>
            <a href="/workspace" style={{ color: "#c2bfff", fontWeight: 700 }}>AI Workspace ↗</a>
            <a href="/studio" style={{ color: "#c2bfff", fontWeight: 700 }}>Creative Studio ↗</a>
            <a href="/flow" style={{ color: "#c2bfff", fontWeight: 700 }}>AI Flow ↗</a>
            <a href="/creation-pipeline" style={{ color: "#c2bfff", fontWeight: 700 }}>Creation Pipeline ↗</a>
          </div>
        </section>
        <p style={{ color: "#777887", fontSize: 12, lineHeight: 1.6, marginTop: 30 }}>
          Features may depend on provider availability, supported formats, device permissions, and ongoing development. This page describes the platform without promising unlimited generation, guaranteed results, or proprietary foundation models.
        </p>
      </article>
    </main>
  );
}
