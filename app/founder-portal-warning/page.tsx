import Link from "next/link";

export const metadata = {
  title: "Restricted Founder Portal | XELVYQ AI",
  description: "Security notice for the private XELVYQ AI Founder Portal.",
  robots: { index: false, follow: false, noarchive: true },
};

export default function FounderPortalWarningPage() {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: "48px 20px",
        background: "radial-gradient(circle at 50% 0%, #3b1717 0%, #100d12 48%, #08080b 100%)",
        color: "#fff",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <section
        role="alert"
        aria-labelledby="founder-warning-title"
        style={{
          width: "min(100%, 820px)",
          padding: "clamp(28px, 6vw, 64px)",
          border: "2px solid #ef4444",
          borderRadius: 24,
          background: "rgba(18, 13, 17, .96)",
          boxShadow: "0 24px 90px rgba(0,0,0,.55), 0 0 45px rgba(239,68,68,.12)",
          textAlign: "center",
        }}
      >
        <div aria-hidden="true" style={{ fontSize: 64, lineHeight: 1, marginBottom: 24 }}>⚠</div>
        <p style={{ color: "#fca5a5", fontSize: 13, fontWeight: 800, letterSpacing: ".2em", margin: "0 0 16px" }}>
          XELVYQ AI · SECURITY NOTICE
        </p>
        <h1 id="founder-warning-title" style={{ color: "#fff", fontSize: "clamp(30px, 6vw, 54px)", lineHeight: 1.08, margin: "0 0 22px", fontWeight: 900 }}>
          RESTRICTED AREA
        </h1>
        <p style={{ color: "#fecaca", fontSize: "clamp(17px, 2.5vw, 22px)", lineHeight: 1.5, fontWeight: 800, margin: "0 0 20px" }}>
          PRIVATE &amp; CONFIDENTIAL — FOUNDER ACCESS ONLY
        </p>
        <p style={{ color: "#e5e7eb", fontSize: 16, lineHeight: 1.8, margin: "0 auto 18px", maxWidth: 650 }}>
          You are attempting to open a protected company area containing private founder information,
          internal records, and management tools. This page is a warning only; it does not grant access.
        </p>
        <p style={{ color: "#fca5a5", fontSize: 15, lineHeight: 1.8, margin: "0 auto 30px", maxWidth: 650 }}>
          Unauthorized access, use, copying, screenshots, sharing, or distribution of restricted
          information is prohibited. Access to the Founder Portal is separately authenticated and
          limited to the authorized founder account. Attempts to continue without authorization will
          be denied.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12 }}>
          <Link
            href="/"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 48, padding: "0 22px", borderRadius: 999, background: "#fff", color: "#111", textDecoration: "none", fontWeight: 800 }}
          >
            Return to XELVYQ AI
          </Link>
          <Link
            href="/founder/sign-in"
            style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 48, padding: "0 22px", borderRadius: 999, border: "1px solid #f87171", color: "#fecaca", textDecoration: "none", fontWeight: 800 }}
          >
            Authorized founder sign-in
          </Link>
        </div>
        <p style={{ color: "#9ca3af", fontSize: 12, lineHeight: 1.6, margin: "28px 0 0" }}>
          XELVYQ AI · Protected Founder Portal · All access is subject to authentication and authorization.
        </p>
      </section>
    </main>
  );
}
