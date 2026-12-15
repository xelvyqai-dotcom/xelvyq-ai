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
          <p>When you send a message, it is transmitted from your browser to the XELVYQ AI server and then to Google Gemini to generate a response. Uploaded images and supported documents are also sent for processing. Do not submit passwords, payment-card details, government ID numbers, confidential business records, or other highly sensitive information in this preview.</p>
        </section>

        <section className="privacy-section">
          <h2>2. Chat history on this device</h2>
          <p>In the standard mode, this preview saves chat history in your browser's local storage on this device. It is not an encrypted account vault, and anyone with access to the same browser profile may be able to view it. Use <strong>Clear saved chat history</strong> in the sidebar to remove that local copy.</p>
          <p><strong>Temporary mode</strong> keeps new chats only in the current page session and skips saving them to local chat history. It does not stop messages or attachments from being transmitted to XELVYQ's hosting provider and Google Gemini for processing, and it does not erase provider-side records.</p>
        </section>

        <section className="privacy-section">
          <h2>3. AI provider processing</h2>
          <p>XELVYQ AI currently uses the Gemini API. Google's handling of prompts, responses and uploaded content depends on the service classification and applicable terms for the Google Cloud project powering this app. Google's Paid Services terms say prompts and responses are not used to improve Google products, but Google may retain them for a limited period for abuse monitoring. Unpaid Services have different data-use terms and may use submitted content to improve Google products and may involve human review.</p>
          <p>The operator must verify the project's billing and service classification before making stronger privacy promises. We do not currently claim zero data retention, end-to-end encryption, or enterprise compliance.</p>
          <p>Read Google's <a href="https://ai.google.dev/gemini-api/docs/zdr" target="_blank" rel="noreferrer">Gemini API data-retention guidance</a> and <a href="https://ai.google.dev/gemini-api/terms" target="_blank" rel="noreferrer">Gemini API terms</a>.</p>
        </section>

        <section className="privacy-section">
          <h2>4. Hosting and technical data</h2>
          <p>The app is hosted on Vercel. Hosting infrastructure may process technical information such as IP address, request metadata, security events and service logs to operate and protect the service. Account and project features are in beta and depend on the production configuration; do not assume every account feature is available or fully verified.</p>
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
          <p>You can use Temporary mode, clear browser chat history, or stop using the service. Clearing browser history only removes the local copy from this browser; it does not request deletion from Google or hosting infrastructure. Do not use this preview for regulated, medical, legal, financial, or highly confidential records.</p>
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
