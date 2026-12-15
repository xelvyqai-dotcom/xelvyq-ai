import Link from "next/link";

export const metadata = {
  title: "Privacy & Data Policy — XELVYQ AI",
  description: "Read how XELVYQ AI processes conversations, uploaded files, account data and privacy choices, including the safeguards and limits of this preview.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy & Data Policy | XELVYQ AI",
    description: "How XELVYQ AI processes conversations, uploaded files and personal data.",
    url: "https://www.xelvyqai.live/privacy",
    type: "article",
  },
};

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <div className="privacy-page-inner">
        <Link href="/" className="privacy-back">← Back to XELVYQ AI</Link>
        <p className="privacy-eyebrow">XELVYQ AI · PRIVACY</p>
        <h1 className="privacy-title">Your data deserves care.</h1>
        <p className="privacy-intro">This page explains what happens when you use this preview of XELVYQ AI. It is written to be clear about both our safeguards and the limits of this early version.</p>

        <section className="privacy-section">
          <h2>1. What happens to your conversations</h2>
          <p>When you send a message, it is transmitted from your browser to XELVYQ AI's server. Depending on server-side configuration and provider availability, the request may be processed by OpenAI, Google Gemini or Anthropic Claude. If a provider is unavailable, XELVYQ AI may retry the request with another configured provider. Supported uploaded images, documents and audio files may also be sent to the provider processing that request. Do not submit passwords, payment-card details, government ID numbers, confidential business records, or other highly sensitive information in this preview.</p>
        </section>

        <section className="privacy-section">
          <h2>2. Chat history on this device</h2>
          <p>In the standard mode, this preview saves chat history in your browser's local storage on this device. It is not an encrypted account vault, and anyone with access to the same browser profile may be able to view it. Use <strong>Clear saved chat history</strong> in the sidebar to remove that local copy.</p>
          <p><strong>Temporary mode</strong> keeps new chats only in the current page session and skips saving them to local chat history. It does not stop messages or attachments from being transmitted to XELVYQ AI's hosting provider and the AI provider used to process the request, and it does not erase provider-side records.</p>
        </section>

        <section className="privacy-section">
          <h2>3. AI provider processing</h2>
          <p>Requests may be processed by OpenAI, Google Gemini or Anthropic Claude, depending on the providers configured for the service and whether a primary provider is available. Each provider handles prompts, responses and supported uploaded content under its own terms and data-handling practices. Those practices, including retention and use of submitted content, may differ by provider, account type and service configuration. XELVYQ AI does not control the independent providers' data-handling practices.</p>
          <p>The operator must verify the applicable provider accounts, service terms and data settings before making stronger privacy promises. We do not currently claim zero data retention, end-to-end encryption, or enterprise compliance.</p>
          <p>For details, review the applicable provider documentation: <a href="https://platform.openai.com/docs/guides/your-data" target="_blank" rel="noreferrer">OpenAI data controls</a>, <a href="https://ai.google.dev/gemini-api/docs/zdr" target="_blank" rel="noreferrer">Gemini API data-retention guidance</a> and <a href="https://privacy.anthropic.com/" target="_blank" rel="noreferrer">Anthropic privacy information</a>.</p>
        </section>

        <section className="privacy-section">
          <h2>4. Hosting and technical data</h2>
          <p>The app is hosted on Vercel. Hosting infrastructure may process technical information such as IP address, request metadata, security events and service logs to operate and protect the service. For relevant weather questions, the server may query Open-Meteo. For place lookups, it may query OpenStreetMap's Nominatim service using the place-search text. Account and project features are in beta and depend on the production configuration; do not assume every account feature is available or fully verified.</p>
        </section>

        <section className="privacy-section">
          <h2>5. Security safeguards</h2>
          <ul>
            <li>AI provider credentials are kept server-side and are not intentionally sent to the browser.</li>
            <li>Requests are checked for same-origin access and size limits.</li>
            <li>Uploaded files have type and signature checks, with file-count and size limits.</li>
            <li>API requests have best-effort rate limiting. It is not a global, distributed limit across all server instances.</li>
            <li>Security headers and no-store response headers are configured.</li>
          </ul>
          <p>These controls reduce risk but cannot guarantee that a service is immune from attack. This preview has not been independently security-audited.</p>
        </section>

        <section className="privacy-section">
          <h2>6. Your choices</h2>
          <p>You can use Temporary mode, clear browser chat history, or stop using the service. Clearing browser history only removes the local copy from this browser; it does not request deletion from the AI provider or hosting infrastructure. Do not use this preview for regulated, medical, legal, financial, or highly confidential records.</p>
        </section>

        <section className="privacy-section">
          <h2>7. Remote-work interest submissions</h2>
          <p>If you submit the Work From Home interest form, we collect the name, email address, city and country, work area of interest, experience level, availability and any optional message you choose to provide. We use these details to review your expression of interest and contact you about relevant future opportunities. Submissions are stored in the XELVYQ AI project's database and are not displayed publicly. The form does not ask for a CV, identity document, payment details or other sensitive records.</p>
          <p>Submitting the form is not a job application to a confirmed vacancy, a job offer or a guarantee of placement. Do not pay anyone claiming to guarantee selection. Do not include sensitive personal information in the optional message.</p>
        </section>

        <section className="privacy-section">
          <h2>8. Changes and contact</h2>
          <p>This is an early-stage preview policy and must be updated with the operator's verified business contact details, retention schedule and applicable legal requirements before a public commercial launch. Do not rely on this page as a legal compliance certification.</p>
        </section>
        <p className="privacy-updated">Preview policy · Last updated December 2026</p>
      </div>
    </main>
  );
}
