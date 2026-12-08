"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { ArrowUp, ChevronDown, Menu, Plus, Sparkles, PanelLeftClose, PanelLeftOpen, MessageSquare, Paperclip, Globe2, X, Copy, Check, Camera, ScanLine, FileUp } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string; attachments?: string[] };

function XelvyqMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <path d="M8 7L20 20L8 33" stroke="url(#xelvyq-mark)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M32 7L20 20L32 33" stroke="url(#xelvyq-mark)" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20 5V12M20 28V35" stroke="#B9A5FF" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="20" cy="20" r="3.2" fill="#E8E1FF" />
      <defs><linearGradient id="xelvyq-mark" x1="8" y1="7" x2="32" y2="33" gradientUnits="userSpaceOnUse"><stop stopColor="#BCA8FF"/><stop offset="1" stopColor="#76E4D0"/></linearGradient></defs>
    </svg>
  );
}
type Chat = { id: string; title: string; messages: Message[] };

const starterPrompts = [
  { icon: "✦", title: "Explore an idea", detail: "Turn a rough thought into a clear plan." },
  { icon: "⌘", title: "Write something", detail: "Draft, rewrite or sharpen your words." },
  { icon: "⌕", title: "Understand a topic", detail: "Get a clear explanation, step by step." },
  { icon: "⌁", title: "Build a project", detail: "Break a big goal into practical steps." },
  { icon: "↗", title: "Create a launch plan", detail: "Turn an ambitious idea into next steps." },
  { icon: "✧", title: "Find fresh ideas", detail: "Explore creative angles and possibilities." },
];

export default function Home() {
  const [chats, setChats] = useState<Chat[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const [processingAttachments, setProcessingAttachments] = useState(false);
  const filePickerRef = useRef<HTMLInputElement>(null);
  const cameraPickerRef = useRef<HTMLInputElement>(null);
  const scanPickerRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [streamStarted, setStreamStarted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const model = "XELVYQ Fast";
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeChat = chats.find((chat) => chat.id === activeId);
  const messages = activeChat?.messages ?? [];

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("xelvyq-chat-history-v1");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) setChats(parsed);
      }
    } catch {
      // Ignore unavailable or invalid local chat history.
    } finally {
      setHistoryLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!historyLoaded) return;
    try {
      window.localStorage.setItem("xelvyq-chat-history-v1", JSON.stringify(chats));
    } catch {
      // Chat still works when browser storage is unavailable or full.
    }
  }, [chats, historyLoaded]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function copyReply(content: string, index: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      setError("Copy is unavailable in this browser.");
    }
  }

  function newChat() {
    setActiveId(null);
    setInput("");
    setAttachments([]);
    setError("");
  }

  function updateMessages(id: string, next: Message[]) {
    setChats((current) => current.map((chat) => chat.id === id ? { ...chat, messages: next } : chat));
  }

  async function sendMessage(text = input, filesToSend: File[] = attachments) {
    const prompt = text.trim() || (filesToSend.length ? "Please analyze the attached file(s) and answer based on their contents." : "");
    if ((!prompt && filesToSend.length === 0) || busy) return;
    setInput("");
    setAttachments([]);
    setError("");
    setStreamStarted(false);
    const id = activeId ?? crypto.randomUUID();
    const nextMessages: Message[] = [...messages, { role: "user", content: prompt, attachments: filesToSend.map((file) => file.name) }];
    if (!activeId) {
      setActiveId(id);
      setChats((current) => [{ id, title: prompt.slice(0, 42), messages: nextMessages }, ...current]);
    } else {
      updateMessages(id, nextMessages);
    }
    setBusy(true);
    try {
      const formData = new FormData();
      formData.append("messages", JSON.stringify(nextMessages.slice(-20).map(({ role, content }) => ({ role, content }))));
      filesToSend.forEach((file) => formData.append("files", file, file.name));
      const response = await fetch("/api/chat", { method: "POST", body: formData });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "The assistant couldn't respond. Please try again.");
      }
      if (!response.body) throw new Error("Streaming is unavailable in this browser. Please try again.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let reply = "";
      const consumeEvent = (event: string) => {
        const dataLines = event
          .split("\n")
          .filter((line) => line.startsWith("data:"))
          .map((line) => line.slice(5).trim());
        if (dataLines.length === 0) return;
        const raw = dataLines.join("\n");
        if (!raw || raw === "[DONE]") return;
        try {
          const chunk = JSON.parse(raw);
          const textPart = chunk?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
          if (textPart) {
            reply += textPart;
            setStreamStarted(true);
            updateMessages(id, [...nextMessages, { role: "assistant", content: reply }]);
          }
        } catch {
          // Ignore non-JSON keepalive or incomplete SSE events.
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        // Gemini SSE may use CRLF separators. Normalize them before splitting events.
        buffer = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";
        for (const event of events) consumeEvent(event);
      }
      buffer += decoder.decode();
      if (buffer.trim()) consumeEvent(buffer);
      if (!reply.trim()) throw new Error("Gemini returned an empty response. Please try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStreamStarted(false);
      updateMessages(id, nextMessages);
    } finally {
      setBusy(false);
      setStreamStarted(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input, attachments);
  }

  async function optimizePhoto(file: File): Promise<File> {
    // Skip small images; compress larger camera photos to reduce upload time.
    if (!file.type.startsWith("image/") || file.size < 500 * 1024 || !("createImageBitmap" in window)) return file;
    try {
      const bitmap = await createImageBitmap(file);
      const maxEdge = 1600;
      const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
      if (scale === 1 && file.size < 1.2 * 1024 * 1024) { bitmap.close(); return file; }
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) { bitmap.close(); return file; }
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.78));
      if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return file;
      const baseName = file.name.replace(/\.[^.]+$/, "");
      return new File([blob], baseName + ".webp", { type: "image/webp", lastModified: Date.now() });
    } catch {
      // If a mobile format such as HEIC cannot be decoded, keep the original file.
      return file;
    }
  }

  async function addFiles(fileList: FileList | null) {
    if (!fileList?.length || processingAttachments) return;
    const incoming = Array.from(fileList);
    const allowed = incoming.filter((file) => /^(image\/(png|jpeg|webp|heic|heif)|application\/pdf|text\/plain|text\/csv|application\/json)$/.test(file.type) || /\.(pdf|txt|md|csv|json)$/i.test(file.name));
    const rejected = allowed.length !== incoming.length;
    if (allowed.length === 0) { setError("Supported files: images, PDF, TXT, MD, CSV and JSON."); return; }
    setProcessingAttachments(true);
    setError("");
    try {
      const optimized = await Promise.all(allowed.map(optimizePhoto));
      const combined = [...attachments, ...optimized];
      if (combined.length > 4) { setError("Please attach up to 4 files at a time."); return; }
      const totalBytes = combined.reduce((sum, file) => sum + file.size, 0);
      if (optimized.some((file) => file.size > 3 * 1024 * 1024) || totalBytes > 4 * 1024 * 1024) {
        setError("Each file must be under 3 MB and all attachments together under 4 MB. Try a smaller file.");
        return;
      }
      setAttachments(combined);
      if (rejected) setError("Some files were skipped. Supported files: images, PDF, TXT, MD, CSV and JSON.");
    } finally { setProcessingAttachments(false); }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className="shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
        <div className="brand-row">
          <div className="brand-mark"><XelvyqMark size={23} /></div>
          {sidebarOpen && <span className="brand-name">XELVYQ<span> AI</span></span>}
          <button className="icon-button collapse-button" aria-label="Toggle sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
        </div>
        <button className="new-chat" onClick={newChat}><Plus size={17} /><span>New conversation</span><kbd>⌘ K</kbd></button>
        {sidebarOpen && <>
          <div className="side-label">WORKSPACE</div>
          <button className="nav-item active"><MessageSquare size={16} /> Chat</button>
          <button className="nav-item" onClick={() => setError("Research tools are coming in a future release.")}><Globe2 size={16} /> Research <span className="soon">SOON</span></button>
          <div className="history-head"><span className="side-label">RECENT</span></div>
          <div className="chat-list">
            {chats.map((chat) => <button key={chat.id} className={`history-item ${activeId === chat.id ? "selected" : ""}`} onClick={() => { setActiveId(chat.id); setError(""); }}>
              <MessageSquare size={14} /><span>{chat.title}</span>
            </button>)}
            {chats.length === 0 && <p className="empty-history">Your conversations will appear here.</p>}
          </div>
          <div className="sidebar-bottom">
            <div className="profile-avatar"><XelvyqMark size={18} /></div>
            <div className="profile-copy"><strong>XELVYQ</strong><span>Personal workspace</span></div>
            <span className="online-dot" />
          </div>
        </>}
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="top-left">
            {!sidebarOpen && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>}
            <div className="model-wrap"><button className="model-picker" type="button" aria-label="Active model">
              <span className="model-spark"><Sparkles size={14} /></span>{model}<ChevronDown size={14} />
            </button></div>
          </div>
          <div className="top-right"><span className="status-dot" /> <span>PREVIEW</span><button className="share-button" onClick={() => { void navigator.clipboard?.writeText(window.location.href); }}>Share <ArrowUp size={13} /></button></div>
        </header>

        <div className="conversation">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR AI WORKSPACE <span className="eyebrow-line" /></div>
              <div className="hero-symbol"><div className="symbol-orbit orbit-one" /><div className="symbol-orbit orbit-two" /><div className="symbol-core"><XelvyqMark size={37} /></div><span className="symbol-star star-one">✦</span><span className="symbol-star star-two">✧</span></div>
              <h1>Think beyond<span>.</span></h1>
              <p className="hero-subtitle">A clearer way to explore ideas, solve problems<br className="desktop-break" /> and make what comes next.</p>
              <div className="prompt-grid">
                {starterPrompts.map((item) => <button className="prompt-card" key={item.title} onClick={() => setInput(item.title + ": ")}>
                  <span className="prompt-icon">{item.icon}</span><strong>{item.title}</strong><span>{item.detail}</span>
                </button>)}
              </div>
              <div className="welcome-note"><Sparkles size={13} /> Your ideas, accelerated by AI.</div>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message, index) => <article className={`message ${message.role}`} key={index}>
                <div className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Sparkles size={15} /> : "Y"}</div>
                <div className="message-body"><div className="message-heading"><div className="message-label">{message.role === "assistant" ? "XELVYQ AI" : "YOU"}</div>{message.role === "assistant" && <button className="copy-reply" onClick={() => void copyReply(message.content, index)} aria-label="Copy response">{copiedIndex === index ? <Check size={13} /> : <Copy size={13} />}{copiedIndex === index ? "Copied" : "Copy"}</button>}</div>{message.attachments?.length ? <div className="sent-attachments">{message.attachments.map((name) => <span key={name}><FileUp size={13} />{name}</span>)}</div> : null}<p>{message.content}</p></div>
              </article>)}
              {busy && !streamStarted && <article className="message assistant"><div className="message-avatar assistant"><Sparkles size={15} /></div><div className="message-body"><div className="message-label">XELVYQ AI</div><div className="typing"><i /><i /><i /></div></div></article>}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-area">
          {error && <div className="error-message"><span>{error}</span><button onClick={() => setError("")}><X size={14} /></button></div>}
          <form className="composer" onSubmit={handleSubmit}>
            <input ref={filePickerRef} type="file" hidden multiple accept="image/*,application/pdf,text/plain,text/csv,application/json,.md" onChange={(event) => { void addFiles(event.target.files); event.currentTarget.value = ""; }} />
            <input ref={cameraPickerRef} type="file" hidden accept="image/*" capture="environment" onChange={(event) => { void addFiles(event.target.files); event.currentTarget.value = ""; }} />
            <input ref={scanPickerRef} type="file" hidden accept="image/*,application/pdf" capture="environment" onChange={(event) => { void addFiles(event.target.files); event.currentTarget.value = ""; }} />
            {processingAttachments && <div className="attachment-preview"><span className="attachment-chip">Optimizing attachments…</span></div>}
            {attachments.length > 0 && <div className="attachment-preview">{attachments.map((file, index) => <span className="attachment-chip" key={`${file.name}-${index}`}><FileUp size={13} />{file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachments((current) => current.filter((_, i) => i !== index))}><X size={12} /></button></span>)}</div>}
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask XELVYQ anything..." rows={1} aria-label="Message XELVYQ AI" />
            <div className="composer-tools"><div className="tool-left"><button type="button" className="tool-button" title="Upload files or pictures" aria-label="Upload files or pictures" onClick={() => filePickerRef.current?.click()}><Paperclip size={16} /></button><button type="button" className="tool-button" title="Take a photo" aria-label="Take a photo" onClick={() => cameraPickerRef.current?.click()}><Camera size={16} /></button><button type="button" className="tool-button" title="Scan a page or document" aria-label="Scan a page or document" onClick={() => scanPickerRef.current?.click()}><ScanLine size={16} /></button><span className="tool-divider" /><span className="composer-hint">Be curious. Build something.</span></div><div className="tool-right"><span className="keyboard-hint">↵ to send</span><button className="send-button" type="submit" disabled={(!input.trim() && attachments.length === 0) || busy || processingAttachments} aria-label="Send message"><ArrowUp size={18} /></button></div></div>
          </form>
          <p className="disclaimer">XELVYQ AI can make mistakes. Verify important information.</p>
        </div>
      </section>
    </main>
  );
}
