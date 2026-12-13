"use client";

import { FormEvent, useState } from "react";

const roleOptions = [
  "Customer support",
  "Content & social media",
  "Design & creative",
  "Software & AI",
  "Research & data",
  "Operations",
  "Open to different areas",
];

export default function WorkFromHomeForm() {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setStatus(null);
    const form = event.currentTarget;
    const values = new FormData(form);
    const payload = Object.fromEntries(values.entries());
    payload.consent = values.get("consent") === "on" ? "true" : "false";
    try {
      const response = await fetch("/api/work-from-home", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "We couldn't submit your details. Please try again.");
      form.reset();
      setStatus({ kind: "success", text: "You're on the interest list. If a relevant opportunity becomes available, our team may contact you by email." });
    } catch (error) {
      setStatus({ kind: "error", text: error instanceof Error ? error.message : "Submission failed. Please try again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="remote-form" onSubmit={submit}>
      <div className="remote-form-heading"><span>JOIN THE NETWORK</span><h3>Tell us about yourself</h3><p>It takes about two minutes.</p></div>
      <div className="remote-form-grid">
        <label>Full name<input name="fullName" autoComplete="name" minLength={2} maxLength={80} placeholder="Your name" required /></label>
        <label>Email address<input name="email" type="email" autoComplete="email" maxLength={254} placeholder="you@example.com" required /></label>
        <label className="remote-field-wide">Current city & country<input name="location" autoComplete="country-name" maxLength={100} placeholder="e.g. Bengaluru, India" required /></label>
        <label>Area of interest<select name="roleInterest" defaultValue="" required><option value="" disabled>Select an area</option>{roleOptions.map((role) => <option key={role}>{role}</option>)}</select></label>
        <label>Experience level<select name="experienceLevel" defaultValue="" required><option value="" disabled>Select level</option><option>Student / beginner</option><option>Entry level</option><option>1–3 years</option><option>4–7 years</option><option>8+ years</option></select></label>
        <label className="remote-field-wide">Availability<select name="availability" defaultValue="Part-time or flexible"><option>Full-time</option><option>Part-time or flexible</option><option>Freelance / project-based</option><option>Internship</option></select></label>
        <label className="remote-field-wide">A little about your skills (optional)<textarea name="message" rows={4} maxLength={1200} placeholder="Share your skills, portfolio link (if public), or the kind of remote work you're looking for." /></label>
        <label className="remote-honeypot" aria-hidden="true">Leave this field empty<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <label className="remote-consent"><input type="checkbox" name="consent" required /><span>I agree that XELVYQ AI may use these details to review my expression of interest and contact me about relevant future opportunities. I understand this is not a job offer.</span></label>
      <button className="remote-submit" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit interest"} <span>↗</span></button>
      {status && <p className={status.kind === "success" ? "remote-form-status success" : "remote-form-status error"} role="status">{status.text}</p>}
      <p className="remote-form-privacy">Your details are submitted securely for recruitment-interest review. See our <a href="/privacy">privacy policy</a>.</p>
    </form>
  );
}
