"use client";

import { useState } from "react";
import { ChevronDown, ArrowUpRight, Sparkles, LockKeyhole } from "lucide-react";

const groups = [
  {
    title: "SOLUTIONS",
    links: [
      ["AI Chat", "/"],
      ["Research & answers", "/"],
      ["Writing & ideas", "/"],
      ["File & image tools", "/"],
    ],
  },
  {
    title: "PLATFORM",
    links: [
      ["XELVYQ AI workspace", "/"],
      ["Explore the platform", "/"],
      ["Plans & pricing", "/pricing"],
      ["Digital identity card", "/identity-card"],
      ["Security Center", "/security"],
      ["Notification Center", "/notifications"],
      ["Meet the founder", "/founder"],
    ],
  },
  {
    title: "TECHNOLOGY",
    links: [
      ["AI capabilities", "/capabilities"],
      ["Privacy & data", "/privacy"],
      ["Security information", "/privacy"],
    ],
  },
  {
    title: "COMPANY",
    links: [
      ["About XELVYQ AI", "/about"],
      ["Work from home", "/work-from-home"],
      ["Founder", "/founder"],
    ],
  },
];

export default function SiteFooter() {
  const [menuOpen, setMenuOpen] = useState(true);

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="site-footer-top">
          <a className="site-footer-brand" href="/" aria-label="XELVYQ AI home">
            <span className="site-footer-mark">X</span>
            <span>XELVYQ<span className="site-footer-brand-ai"> AI</span></span>
          </a>
          <button
            className="site-footer-toggle"
            type="button"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? "Close menu" : "Explore XELVYQ"}
            <ChevronDown size={17} className={menuOpen ? "is-open" : ""} />
          </button>
        </div>

        {menuOpen && (
          <nav className="site-footer-grid" aria-label="Footer navigation">
            {groups.map((group) => (
              <div className="site-footer-group" key={group.title}>
                <h2>{group.title}</h2>
                {group.links.map(([label, href]) => (
                  <a href={href} key={label}>
                    {label}
                    {href.startsWith("mailto:") && <ArrowUpRight size={13} />}
                  </a>
                ))}
              </div>
            ))}
          </nav>
        )}

        <div className="site-footer-message">
          <div className="site-footer-message-mark"><Sparkles size={17} /></div>
          <div>
            <strong>Think beyond.</strong>
            <span>Ideas, research and possibilities—together in one AI workspace.</span>
          </div>
          <a href="/" className="site-footer-try">Explore XELVYQ AI <ArrowUpRight size={14} /></a>
        </div>

        <div className="site-footer-bottom">
          <span>© {new Date().getFullYear()} XELVYQ AI. All rights reserved.</span>
          <div>
            <a href="/privacy">Privacy &amp; data policy</a>
            <a href="/founder">Founder</a>
            <a href="/identity-card">Digital identity card</a>
            <a href="/security">Security Center</a>
            <a href="/notifications">Notification Center</a>
            <a href="/founder-portal-warning" className="site-footer-founder-portal" aria-label="Private Founder Portal — authorized founder access only"><LockKeyhole size={13} aria-hidden="true" /> Founder Portal</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
