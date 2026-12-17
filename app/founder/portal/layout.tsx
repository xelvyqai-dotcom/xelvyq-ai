import type { ReactNode } from "react";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default function FounderPortalLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <aside
        role="note"
        aria-label="Private founder portal security warning"
        style={{
          position: "relative",
          zIndex: 20,
          padding: "12px 18px",
          background: "#24120f",
          color: "#ffe4d6",
          borderBottom: "1px solid #9a4b35",
          fontFamily: "Arial,sans-serif",
          fontSize: 12,
          lineHeight: 1.65,
        }}
      >
        <strong style={{ color: "#ffb49b", letterSpacing: ".08em" }}>⚠ PRIVATE & CONFIDENTIAL — FOUNDER ACCESS ONLY</strong>
        <div>
          This area contains restricted company information. Access is limited to the verified founder account.
          Do not share this page, screenshots, credentials, recovery codes, or exported records. Unauthorized
          access is blocked. Sign out on shared devices and keep your account protected with a unique password
          and multi-factor authentication.
        </div>
      </aside>
      {children}
    </>
  );
}
