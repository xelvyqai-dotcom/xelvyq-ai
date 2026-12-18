"use client";

import { useEffect, useState } from "react";
import "./brand-intro.css";

const INTRO_KEY = "xelvyq-brand-intro-shown-v1";

export default function BrandIntro() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(INTRO_KEY) === "1") return;
      window.sessionStorage.setItem(INTRO_KEY, "1");
    } catch {
      // If storage is unavailable, still show the intro for this page visit.
    }
    setVisible(true);
    const timer = window.setTimeout(() => setVisible(false), 2700);
    return () => window.clearTimeout(timer);
  }, []);

  if (!visible) return null;

  return (
    <div className="xelvyq-brand-intro" role="status" aria-label="XELVYQ AI">
      <div className="xelvyq-intro-content">
        <div className="xelvyq-intro-logo-wrap">
          <div className="xelvyq-intro-aura" />
          <img
            className="xelvyq-intro-logo"
            src="/xelvyq-official-logo.svg"
            alt="XELVYQ AI logo"
            width="176"
            height="176"
          />
        </div>
        <div className="xelvyq-intro-name" aria-label="XELVYQ AI">
          {"XELVYQ AI".split("").map((letter, index) => (
            <span key={index} style={{ animationDelay: `${650 + index * 75}ms` }}>
              {letter === " " ? "\u00a0" : letter}
            </span>
          ))}
        </div>
        <div className="xelvyq-intro-line" />
      </div>
    </div>
  );
}
