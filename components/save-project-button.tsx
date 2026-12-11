"use client";

import { useState } from "react";
import { Bookmark, Check, LoaderCircle } from "lucide-react";

export default function SaveProjectButton({ title, kind, content }: {
  title: string; kind: "director" | "video" | "image" | "film-edit"; content: unknown;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");
  async function save() {
    setState("saving"); setError("");
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, kind, content }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        window.location.assign("/login?next=/projects");
        return;
      }
      if (!response.ok) throw new Error(data.error || "Could not save project.");
      setState("saved");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not save project.");
      setState("idle");
    }
  }
  return <div style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
    <button type="button" className="studio-download" onClick={() => void save()} disabled={state === "saving"}>
      {state === "saving" ? <LoaderCircle size={14} className="studio-spin"/> : state === "saved" ? <Check size={14}/> : <Bookmark size={14}/>}
      {state === "saved" ? "Saved to projects" : state === "saving" ? "Saving…" : "Save project"}
    </button>
    {error && <span className="studio-error" role="alert">{error}</span>}
  </div>;
}
