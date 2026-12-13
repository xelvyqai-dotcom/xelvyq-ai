"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";

type Job = {
  id: string; title: string; description: string; job_type: string; workplace: string;
  eligible_countries: string[]; currency: string; pay_min: number; pay_max: number;
  pay_frequency: string; payment_terms: string; application_url: string | null;
  published_at: string; remote_employers: { company_name: string; website: string; country: string } | null;
};

const inputStyle: React.CSSProperties = { width: "100%", padding: "12px 13px", borderRadius: 9, border: "1px solid rgba(155,177,220,.2)", background: "#101522", color: "#f5f8ff", fontSize: 12, outline: "none" };
const labelStyle: React.CSSProperties = { display: "block", margin: "13px 0 7px", color: "#aeb8cc", fontSize: 10, letterSpacing: 1, fontWeight: 700 };

export default function WorkFromHomePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [applying, setApplying] = useState(false);
  const [applicationMessage, setApplicationMessage] = useState("");
  const [employerBusy, setEmployerBusy] = useState(false);
  const [employerMessage, setEmployerMessage] = useState("");
  const [employerError, setEmployerError] = useState("");
  const [employer, setEmployer] = useState({ companyName: "", website: "", contactEmail: "", country: "", registrationReference: "", businessDescription: "" });

  useEffect(() => {
    fetch("/api/work-from-home/jobs", { cache: "no-store" })
      .then(async response => { const data = await response.json(); setJobs(data.jobs ?? []); setUnavailable(!response.ok || !!data.unavailable); })
      .catch(() => setUnavailable(true))
      .finally(() => setLoading(false));
  }, []);

  async function apply(event: FormEvent) {
    event.preventDefault(); if (!selectedJob) return;
    setApplying(true); setApplicationMessage("");
    try {
      const response = await fetch("/api/work-from-home/applications", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jobId: selectedJob.id, coverNote }) });
      const data = await response.json();
      if (response.status === 401) { window.location.href = "/login?next=/work-from-home"; return; }
      if (!response.ok) throw new Error(data.error || "Application could not be submitted.");
      setApplicationMessage("Application submitted successfully."); setSelectedJob(null); setCoverNote("");
    } catch (error) { setApplicationMessage(error instanceof Error ? error.message : "Please try again."); }
    finally { setApplying(false); }
  }

  async function requestEmployerReview(event: FormEvent) {
    event.preventDefault(); setEmployerBusy(true); setEmployerError(""); setEmployerMessage("");
    try {
      const response = await fetch("/api/work-from-home/employers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(employer) });
      const data = await response.json();
      if (response.status === 401) { window.location.href = "/login?next=/work-from-home"; return; }
      if (!response.ok) throw new Error(data.error || "Request could not be submitted.");
      setEmployerMessage(data.message || "Verification request received.");
      setEmployer({ companyName: "", website: "", contactEmail: "", country: "", registrationReference: "", businessDescription: "" });
    } catch (error) { setEmployerError(error instanceof Error ? error.message : "Please try again."); }
    finally { setEmployerBusy(false); }
  }

  return (
    <main className="remote-page">
      <header className="remote-topbar">
        <Link className="remote-brand" href="/"><span className="remote-brand-mark">X</span><span>XELVYQ <i>AI</i></span></Link>
        <nav aria-label="Main navigation"><Link href="/">AI workspace</Link><Link href="/pricing">Plans</Link><a className="remote-nav-cta" href="#jobs">Explore jobs <span>↗</span></a></nav>
      </header>
      <section className="remote-hero">
        <div className="remote-hero-copy">
          <div className="remote-eyebrow"><span /> XELVYQ AI · REMOTE WORK</div>
          <h1>Real work.<br /><em>Transparent pay.</em></h1>
          <p>Discover remote opportunities from employers who pass our verification process. Every listing must show the role, work arrangement, compensation and payment terms.</p>
          <div className="remote-hero-actions"><a className="remote-primary" href="#jobs">Browse verified jobs <span>↗</span></a><a className="remote-secondary" href="#employers">I’m hiring</a></div>
          <div className="remote-trust-row"><span>✓ Employer review required</span><span>✓ Pay disclosed on listings</span><span>✓ No applicant fees</span></div>
        </div>
        <div className="remote-visual" aria-hidden="true"><div className="remote-orbit remote-orbit-a" /><div className="remote-orbit remote-orbit-b" /><div className="remote-glass-card"><div className="remote-card-top"><span className="remote-card-dot" /> XELVYQ WORK <span className="remote-card-live">VERIFIED</span></div><div className="remote-card-symbol">X</div><strong>Work that’s worth your time.</strong><p>Real employers. Clear expectations. Transparent compensation.</p><div className="remote-card-tags"><span>Remote</span><span>Verified</span><span>Paid roles</span></div></div><div className="remote-float remote-float-one">🌍 <span>Remote opportunities</span></div><div className="remote-float remote-float-two">✦ <span>Pay shown upfront</span></div></div>
      </section>
      <section className="remote-section" id="jobs">
        <div className="remote-section-heading"><div><div className="remote-eyebrow">LIVE OPPORTUNITIES</div><h2>Verified remote jobs</h2></div><p>Only published roles from verified employers appear here. Check each listing for eligibility, pay and payment terms.</p></div>
        {loading ? <p className="remote-empty">Loading verified opportunities…</p> : unavailable ? <p className="remote-empty">Job listings are temporarily unavailable. Please try again later.</p> : jobs.length === 0 ? <div className="remote-empty-card"><span className="remote-coming-soon-dot" /><h3>No verified vacancies yet</h3><p>We haven’t published any jobs. We’ll show opportunities here only after an employer and its vacancy have been reviewed. Please check back soon.</p></div> :
          <div className="remote-area-grid">{jobs.map(job => <article className="remote-area-card" key={job.id}>
            <div className="remote-job-meta"><span>{job.job_type}</span><span>{job.workplace}</span></div><h3>{job.title}</h3><p>{job.remote_employers?.company_name || "Verified employer"} · {job.remote_employers?.country || "Location disclosed in listing"}</p>
            <strong className="remote-job-pay">{job.currency} {Number(job.pay_min).toLocaleString()}–{Number(job.pay_max).toLocaleString()} / {job.pay_frequency}</strong>
            <p>{job.description}</p><p><b>Payment terms:</b> {job.payment_terms}</p>
            <div className="remote-job-actions"><button type="button" className="remote-secondary" onClick={() => { setSelectedJob(job); setApplicationMessage(""); }}>Apply through XELVYQ</button>{job.application_url && <a className="remote-secondary" href={job.application_url} target="_blank" rel="noreferrer">Employer site ↗</a>}</div>
          </article>)}</div>}
        {applicationMessage && <p className="remote-form-status" role="status">{applicationMessage}</p>}
      </section>
      {selectedJob && <section className="remote-section" aria-label="Job application"><form className="remote-form" onSubmit={apply}><div className="remote-form-heading"><span>APPLICATION</span><h3>{selectedJob.title}</h3><p>Apply to this verified listing.</p></div><label style={labelStyle} htmlFor="cover-note">INTRODUCE YOURSELF</label><textarea id="cover-note" required minLength={20} maxLength={2000} value={coverNote} onChange={e => setCoverNote(e.target.value)} placeholder="Share relevant experience and why you’re a fit (20–2,000 characters)." style={{ ...inputStyle, minHeight: 130, resize: "vertical" }} /><button className="remote-submit" disabled={applying}>{applying ? "Submitting…" : "Submit application ↗"}</button><button type="button" className="remote-secondary" style={{ marginTop: 10 }} onClick={() => setSelectedJob(null)}>Cancel</button></form></section>}
      <section className="remote-join-section" id="employers">
        <div className="remote-join-copy"><div className="remote-eyebrow">FOR EMPLOYERS</div><h2>Hire with<br /><em>trust built in.</em></h2><p>Companies can request verification before publishing remote roles. We review business identity and listing details before opportunities become visible to workers.</p><div className="remote-note"><strong>Verification comes first</strong><span>Submitting a request does not automatically verify a company. Job posts remain unpublished until review is completed.</span></div></div>
        <form className="remote-form" onSubmit={requestEmployerReview}>
          <div className="remote-form-heading"><span>EMPLOYER ONBOARDING</span><h3>Request verification</h3><p>Sign in first. Provide accurate company information for review.</p></div>
          <label style={labelStyle} htmlFor="company-name">LEGAL COMPANY NAME</label><input id="company-name" required maxLength={120} value={employer.companyName} onChange={e => setEmployer({ ...employer, companyName: e.target.value })} style={inputStyle} />
          <label style={labelStyle} htmlFor="company-website">OFFICIAL WEBSITE</label><input id="company-website" type="url" required maxLength={300} placeholder="https://company.com" value={employer.website} onChange={e => setEmployer({ ...employer, website: e.target.value })} style={inputStyle} />
          <label style={labelStyle} htmlFor="company-email">BUSINESS CONTACT EMAIL</label><input id="company-email" type="email" required maxLength={254} value={employer.contactEmail} onChange={e => setEmployer({ ...employer, contactEmail: e.target.value })} style={inputStyle} />
          <label style={labelStyle} htmlFor="company-country">COUNTRY OF REGISTRATION</label><input id="company-country" required maxLength={80} value={employer.country} onChange={e => setEmployer({ ...employer, country: e.target.value })} style={inputStyle} />
          <label style={labelStyle} htmlFor="company-registration">BUSINESS REGISTRATION REFERENCE</label><input id="company-registration" required maxLength={120} value={employer.registrationReference} onChange={e => setEmployer({ ...employer, registrationReference: e.target.value })} style={inputStyle} />
          <label style={labelStyle} htmlFor="company-description">WHAT DOES YOUR COMPANY DO?</label><textarea id="company-description" required minLength={20} maxLength={1200} value={employer.businessDescription} onChange={e => setEmployer({ ...employer, businessDescription: e.target.value })} style={{ ...inputStyle, minHeight: 100, resize: "vertical" }} />
          {employerError && <p className="remote-form-status error" role="alert">{employerError}</p>}{employerMessage && <p className="remote-form-status success" role="status">{employerMessage}</p>}
          <button className="remote-submit" disabled={employerBusy}>{employerBusy ? "Submitting…" : "Request employer review ↗"}</button>
          <p className="remote-form-privacy">Employer verification is manual. Never submit false business details. No job can be published until approval.</p>
        </form>
      </section>
      <section className="remote-faq">
        <div><span>01</span><div><h3>Are these jobs genuine?</h3><p>Only jobs from verified employers can be published. We are not claiming that any vacancy exists until it appears in the live listings above.</p></div></div>
        <div><span>02</span><div><h3>How will workers get paid?</h3><p>Each employer must disclose compensation and payment terms. At launch, payment arrangements are agreed directly between the worker and employer; XELVYQ AI does not hold funds or guarantee payment.</p></div></div>
        <div><span>03</span><div><h3>Do applicants pay to apply?</h3><p>No. XELVYQ AI will not charge workers an application fee. Be cautious of any employer asking you to pay to secure a job.</p></div></div>
      </section>
    </main>
  );
}
