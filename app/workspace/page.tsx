"use client";

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { createClient as createSupabaseBrowserClient } from "../../lib/supabase/client";
import { ArrowUp, ChevronDown, Menu, Plus, Bell, Sparkles, PanelLeftClose, PanelLeftOpen, MessageSquare, Paperclip, Globe2, X, Copy, Check, Camera, ScanLine, FileUp, Mic, MicOff, Volume2, VolumeX, UserRound, Settings, Palette, ShieldCheck, Database, Info, Download, User, Share2, Clapperboard, Workflow, CreditCard, FolderOpen, Box } from "lucide-react";

type Message = { role: "user" | "assistant"; content: string; attachments?: string[] };
type Chat = { id: string; title: string; messages: Message[] };

// Hide raw Markdown syntax if a model accidentally includes it in a reply.
function presentAssistantText(content: string) {
  return content
    .replace(/\*/g, "")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-+]\s+/gm, "")
    .replace(/^\s*\d+[.)]\s+/gm, "")
    .replace(/\n{3,}/g, "\n\n");
}
type SpeechResultLike = { 0: { transcript: string }; isFinal: boolean };
type SpeechEventLike = { results: ArrayLike<SpeechResultLike> };
type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: SpeechEventLike) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};
type SpeechWindow = Window & {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
};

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
  const [historyQuery, setHistoryQuery] = useState("");
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [cloudHistory, setCloudHistory] = useState(false);
  const [privateMode, setPrivateMode] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [attachments, setAttachments] = useState<File[]>([]);
  const filePickerRef = useRef<HTMLInputElement>(null);
  const cameraPickerRef = useRef<HTMLInputElement>(null);
  const scanPickerRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordingTimeoutRef = useRef<number | null>(null);
  const [streamStarted, setStreamStarted] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"account" | "general" | "personalization" | "data" | "about">("account");
  const [displayName, setDisplayName] = useState("Guest");
  const [accountUser, setAccountUser] = useState<{id:string;email?:string;phone?:string;user_metadata?:Record<string,unknown>} | null>(null);
  const [phoneInput, setPhoneInput] = useState("");
  const [accountBusy, setAccountBusy] = useState(false);
  const [accountMessage, setAccountMessage] = useState("");
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [membershipOpen, setMembershipOpen] = useState(false);
  const [appearance, setAppearance] = useState<"dark" | "light" | "system">("dark");
  const [responseStyle, setResponseStyle] = useState("Balanced");
  const [language, setLanguage] = useState("English");
  const model = "XELVYQ Auto";
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const [coreMemoryOptIn, setCoreMemoryOptIn] = useState(false);
  const [coreMemoryNote, setCoreMemoryNote] = useState("");
  const [coreDailyFocus, setCoreDailyFocus] = useState("");
  const [coreDataLoaded, setCoreDataLoaded] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const activeChat = chats.find((chat) => chat.id === activeId);
  const messages = activeChat?.messages ?? [];
  const filteredChats = chats.filter((chat) => chat.title.toLowerCase().includes(historyQuery.trim().toLowerCase()));

  useEffect(() => {
    let active = true;
    try {
      const supabase = createSupabaseBrowserClient();
      void supabase.auth.getUser().then(({ data }) => {
        if (!active) return;
        const user = data.user;
        setAccountUser(user ? { id: user.id, email: user.email, phone: user.phone, user_metadata: user.user_metadata } : null);
        if (user) {
          const name = String(user.user_metadata?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "Account");
          setDisplayName(name);
          setPhoneInput(String(user.user_metadata?.profile_phone || user.phone || ""));
        }
      }).catch(() => { if (active) setAccountUser(null); });
    } catch { setAccountUser(null); }
    return () => { active = false; };
  }, []);

  useEffect(() => {
    try {
      const savedCore = window.localStorage.getItem("xelvyq-core-personal-dashboard-v1");
      if (savedCore) {
        const parsed = JSON.parse(savedCore);
        setCoreMemoryOptIn(parsed.memoryEnabled === true);
        setCoreMemoryNote(typeof parsed.memoryNote === "string" ? parsed.memoryNote.slice(0, 1200) : "");
        setCoreDailyFocus(typeof parsed.dailyFocus === "string" ? parsed.dailyFocus.slice(0, 240) : "");
      }
    } catch {
      // Keep CORE personal context empty if browser storage is unavailable.
    } finally {
      setCoreDataLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!coreDataLoaded) return;
    try {
      window.localStorage.setItem("xelvyq-core-personal-dashboard-v1", JSON.stringify({
        memoryEnabled: coreMemoryOptIn,
        memoryNote: coreMemoryOptIn ? coreMemoryNote : "",
        dailyFocus: coreDailyFocus,
      }));
    } catch {
      setError("CORE dashboard could not save to this browser. Your workspace remains available.");
    }
  }, [coreDataLoaded, coreMemoryOptIn, coreMemoryNote, coreDailyFocus]);

  function clearCoreMemory() {
    setCoreMemoryNote("");
    setCoreMemoryOptIn(false);
  }

  function useCoreContext() {
    const context = [
      coreMemoryOptIn && coreMemoryNote.trim() ? "My saved CORE context: " + coreMemoryNote.trim() : "",
      coreDailyFocus.trim() ? "My current focus: " + coreDailyFocus.trim() : "",
    ].filter(Boolean).join("\\n");
    setInput(context ? "Use this context to help me with my next task:\\n" + context + "\\n\\n" : "");
  }

  async function saveAccountDetails() {
    setAccountBusy(true); setAccountMessage("");
    try {
      const response = await fetch("/api/account", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ displayName, phone: phoneInput }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not save account details.");
      setAccountMessage("Account details saved. Phone number is stored as an unverified profile detail.");
    } catch (reason) { setAccountMessage(reason instanceof Error ? reason.message : "Could not save account details."); }
    finally { setAccountBusy(false); }
  }

  async function changeAccountStatus(action: "deactivate" | "delete") {
    const prompt = action === "delete"
      ? "Permanently delete your XELVYQ AI account? This cannot be undone."
      : "Deactivate your XELVYQ AI account? You will be signed out until you reactivate it.";
    if (!window.confirm(prompt)) return;
    setAccountBusy(true); setAccountMessage("");
    try {
      const response = await fetch("/api/account", { method: action === "delete" ? "DELETE" : "POST", headers: { "Content-Type": "application/json" }, ...(action === "deactivate" ? { body: JSON.stringify({ action }) } : {}) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Account action failed.");
      if (action === "delete") { const supabase = createSupabaseBrowserClient(); await supabase.auth.signOut(); window.location.assign("/login?account=deleted"); }
      else window.location.assign("/account/reactivate");
    } catch (reason) { setAccountMessage(reason instanceof Error ? reason.message : "Account action failed."); setAccountBusy(false); }
  }

  useEffect(() => {
    try {
      if (!window.localStorage.getItem("xelvyq-membership-intro-dismissed-v1")) {
        const timer = window.setTimeout(() => setMembershipOpen(true), 850);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Keep the workspace available if browser storage is disabled.
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedPrompt = params.get("prompt");
    if (sharedPrompt && sharedPrompt.trim()) {
      setInput(sharedPrompt.trim().slice(0, 1200));
      setError("A shared XELVYQ prompt is ready. Review it and press send when you're ready.");
      window.history.replaceState({}, "", window.location.pathname + window.location.hash);
    }
  }, []);

  useEffect(() => {
    try {
      const savedSettings = window.localStorage.getItem("xelvyq-account-settings-v1");
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        if (typeof parsed.displayName === "string") setDisplayName(parsed.displayName);
        if (["dark", "light", "system"].includes(parsed.appearance)) setAppearance(parsed.appearance);
        if (["Balanced", "Concise", "Detailed", "Friendly", "Professional"].includes(parsed.responseStyle)) setResponseStyle(parsed.responseStyle);
        if (["English", "Hindi", "Kannada", "Spanish", "French"].includes(parsed.language)) setLanguage(parsed.language);
      }
    } catch {
      // Keep default preferences if saved settings are unavailable.
    } finally {
      setSettingsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!settingsLoaded) return;
    try {
      window.localStorage.setItem("xelvyq-account-settings-v1", JSON.stringify({ displayName, appearance, responseStyle, language }));
    } catch {
      // Preferences remain usable for this session if browser storage is unavailable.
    }
  }, [displayName, appearance, responseStyle, language]);

  // Load account-owned history from Supabase. Guests retain browser-local history.
  useEffect(() => {
    let cancelled = false;
    async function loadHistory() {
      let loadedCloud = false;
      try {
        const response = await fetch("/api/conversations", { cache: "no-store" });
        if (response.ok) {
          const payload = await response.json();
          if (!cancelled && Array.isArray(payload.conversations)) {
            setChats(payload.conversations.map((item: { id: string; title: string; messages: Message[] }) => ({
              id: item.id, title: item.title, messages: Array.isArray(item.messages) ? item.messages : []
            })));
            setCloudHistory(true);
            loadedCloud = true;
          }
        } else if (response.status !== 401 && !cancelled) {
          // Keep the workspace quiet and continue with this device's local history.
          // Cloud sync becomes available once the Supabase conversations migration is applied.
        }
      } catch {
        if (!cancelled) setError("Couldn't connect to conversation storage. Your local chat remains available.");
      } finally {
        if (!cancelled) {
          if (!loadedCloud) {
            try {
              const saved = window.localStorage.getItem("xelvyq-chat-history-v1");
              if (saved) {
                const parsed = JSON.parse(saved);
                if (Array.isArray(parsed)) setChats(parsed);
              }
            } catch { /* Ignore invalid browser history. */ }
          }
          setHistoryLoaded(true);
        }
      }
    }
    void loadHistory();
    return () => { cancelled = true; };
  }, []);

  // Persist each signed-in user's chats to the account so they follow them across devices.
  useEffect(() => {
    if (!historyLoaded || privateMode) return;
    const timeout = window.setTimeout(() => {
      if (cloudHistory) {
        void Promise.all(chats.map(async (chat) => {
          try {
            const response = await fetch("/api/conversations", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(chat),
            });
            if (!response.ok) throw new Error("sync failed");
          } catch {
            setError("A conversation couldn't sync to your account. Check your connection and try again.");
          }
        }));
      } else {
        try { window.localStorage.setItem("xelvyq-chat-history-v1", JSON.stringify(chats)); }
        catch { /* Browser storage may be unavailable or full. */ }
      }
    }, 900);
    return () => window.clearTimeout(timeout);
  }, [chats, historyLoaded, privateMode, cloudHistory]);

  // Keep streaming scrolls immediate; animate only after generation has stopped.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: busy ? "auto" : "smooth", block: "end" });
  }, [messages, busy]);

  useEffect(() => () => {
    recognitionRef.current?.abort();
    if (recordingTimeoutRef.current !== null) window.clearTimeout(recordingTimeoutRef.current);
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
    mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  }, []);

  function stopSpeaking() {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setSpeaking(false);
  }

  function speakReply(content: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setError("Voice playback is not supported in this browser.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(content);
    utterance.lang = navigator.language || "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.onstart = () => setSpeaking(true);
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utterance);
  }

  async function startAudioRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setError("Voice recording is not available in this browser. Please use the upload button or type your message.");
      return;
    }
    try {
      stopSpeaking();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      mediaStreamRef.current = stream;
      const candidates = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];
      const selectedType = candidates.find((type) => MediaRecorder.isTypeSupported(type));
      const recorder = selectedType ? new MediaRecorder(stream, { mimeType: selectedType }) : new MediaRecorder(stream);
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      recorder.onerror = () => {
        setRecording(false);
        setError("The voice recording stopped unexpectedly. Please try again.");
      };
      recorder.onstop = () => {
        if (recordingTimeoutRef.current !== null) window.clearTimeout(recordingTimeoutRef.current);
        recordingTimeoutRef.current = null;
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setRecording(false);
        const mimeType = recorder.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: mimeType });
        if (!blob.size) { setError("No audio was captured. Tap the microphone and try again."); return; }
        if (blob.size > 3 * 1024 * 1024) { setError("That recording is too large. Please record a shorter voice message."); return; }
        const extension = mimeType.includes("mp4") ? "m4a" : mimeType.includes("ogg") ? "ogg" : "webm";
        const audioFile = new File([blob], "xelvyq-voice-" + Date.now() + "." + extension, { type: mimeType });
        void sendMessage("Please transcribe the attached voice recording and respond to the spoken request. If it contains no clear request, provide the transcript.", [audioFile], true);
      };
      mediaRecorderRef.current = recorder;
      setError("");
      setRecording(true);
      recorder.start(250);
      recordingTimeoutRef.current = window.setTimeout(() => {
        if (recorder.state === "recording") recorder.stop();
        setError("Voice recording reached the 30-second limit and was sent for processing.");
      }, 30_000);
    } catch (error) {
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
      setRecording(false);
      const name = error instanceof Error ? error.name : "";
      setError(name === "NotAllowedError" || name === "PermissionDeniedError"
        ? "Microphone access was blocked. Allow microphone access in your browser settings and try again."
        : "Could not access the microphone. Check that your device has a microphone and try again.");
    }
  }

  function startVoiceInput() {
    if (typeof window === "undefined") return;
    if (recording) {
      if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
      return;
    }
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    if (busy) return;
    stopSpeaking();
    const speechWindow = window as SpeechWindow;
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      void startAudioRecording();
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = navigator.language || "en-US";
      recognition.interimResults = false;
      recognition.continuous = false;
      let submitted = false;
      recognition.onresult = (event) => {
        if (submitted) return;
        const transcript = Array.from(event.results)
          .filter((result) => result.isFinal)
          .map((result) => result[0].transcript)
          .join(" ")
          .trim();
        if (!transcript) return;
        submitted = true;
        setListening(false);
        recognitionRef.current = null;
        void sendMessage(transcript, [], true);
      };
      recognition.onerror = (event) => {
        setListening(false);
        recognitionRef.current = null;
        if (event.error !== "aborted" && event.error !== "no-speech") {
          setError(event.error === "not-allowed"
            ? "Microphone access was blocked. Allow microphone access in your browser settings."
            : "I couldn't hear that clearly. Please try speaking again.");
        } else if (event.error === "no-speech") {
          setError("I didn't hear anything. Tap the microphone and try again.");
        }
      };
      recognition.onend = () => {
        setListening(false);
        if (recognitionRef.current === recognition) recognitionRef.current = null;
      };
      recognitionRef.current = recognition;
      setError("");
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      recognitionRef.current = null;
      // Fall back to direct audio recording when the browser exposes speech
      // recognition but cannot start its recognition service.
      void startAudioRecording();
    }
  }

  async function copyReply(content: string, index: number) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedIndex(index);
      window.setTimeout(() => setCopiedIndex(null), 1600);
    } catch {
      setError("Copy is unavailable in this browser.");
    }
  }

  async function shareReply(content: string) {
    const shareText = content.length > 9000 ? content.slice(0, 8900) + "\n\n[Response shortened for sharing]" : content;
    const payload = {
      title: "A response from XELVYQ AI",
      text: shareText + "\n\nTry XELVYQ AI: " + window.location.origin,
      url: window.location.origin,
    };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(payload);
        return;
      }
      await navigator.clipboard.writeText(payload.text);
      setError("Response and XELVYQ AI link copied. Share it with a friend.");
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(payload.text);
        setError("Response and XELVYQ AI link copied. Share it with a friend.");
      } catch {
        setError("Sharing isn't available here. Use Copy to share this response.");
      }
    }
  }

  async function sharePrompt(prompt: string) {
    const url = window.location.origin + "/?prompt=" + encodeURIComponent(prompt);
    const payload = {
      title: "Try this prompt with XELVYQ AI",
      text: "I found a useful AI prompt. Open it in XELVYQ AI and try it:",
      url,
    };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(payload);
      } else {
        await navigator.clipboard.writeText(url);
        setError("Shareable prompt link copied. Send it to a friend.");
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setError("Shareable prompt link copied. Send it to a friend.");
      } catch {
        setError("Couldn't share this prompt in your browser.");
      }
    }
  }

  async function shareApp() {
    const payload = {
      title: "Try XELVYQ AI",
      text: "Explore ideas, research, writing and projects with XELVYQ AI.",
      url: window.location.origin,
    };
    try {
      if (typeof navigator.share === "function") {
        await navigator.share(payload);
      } else {
        await navigator.clipboard.writeText(payload.url);
        setError("XELVYQ AI link copied. Invite someone to try it.");
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(payload.url);
        setError("XELVYQ AI link copied. Invite someone to try it.");
      } catch {
        setError("Sharing isn't available in this browser.");
      }
    }
  }

  function togglePrivateMode() {
    if (!privateMode) {
      setPrivateMode(true);
      setChats([]);
      setActiveId(null);
      setInput("");
      setAttachments([]);
      setError("Temporary mode is on. New chats stay in this browser tab and are not saved to chat history.");
      return;
    }
    setPrivateMode(false);
    try {
      const saved = window.localStorage.getItem("xelvyq-chat-history-v1");
      const parsed = saved ? JSON.parse(saved) : [];
      setChats(Array.isArray(parsed) ? parsed : []);
    } catch {
      setChats([]);
    }
    setActiveId(null);
    setError("Temporary mode is off. New chats will be saved in this browser's local chat history.");
  }

  async function clearSavedHistory() {
    try {
      if (cloudHistory) {
        const response = await fetch("/api/conversations?id=all", { method: "DELETE" });
        if (!response.ok) throw new Error("Cloud deletion failed.");
      }
      window.localStorage.removeItem("xelvyq-chat-history-v1");
      if (!privateMode) setChats([]);
      setActiveId(null);
      setError("Saved conversation history was cleared.");
    } catch {
      setError("Could not clear saved conversation history. Please try again.");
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

  async function sendMessage(text = input, filesToSend: File[] = attachments, speakWhenDone = false, historyOverride?: Message[]) {
    const prompt = text.trim() || (filesToSend.length ? "Please analyze the attached file(s) and answer based on their contents." : "");
    if ((!prompt && filesToSend.length === 0) || busy) return;
    setInput("");
    setAttachments([]);
    setError("");
    setStreamStarted(false);
    const id = activeId ?? crypto.randomUUID();
    const nextMessages: Message[] = [...(historyOverride ?? messages), { role: "user", content: prompt, attachments: filesToSend.map((file) => file.name) }];
    if (!activeId) {
      setActiveId(id);
      setChats((current) => [{ id, title: prompt.slice(0, 42), messages: nextMessages }, ...current]);
    } else {
      updateMessages(id, nextMessages);
    }
    setBusy(true);
    let reply = "";
    let streamFrame: number | null = null;
    let pendingReply = "";
    let reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
    const controller = new AbortController();
    const requestTimeout = window.setTimeout(() => controller.abort(), 52_000);
    try {
      const formData = new FormData();
      formData.append("messages", JSON.stringify(nextMessages.slice(-20).map(({ role, content }) => ({ role, content }))));
      const wantsResearch = /\b(search the web|web search|research|latest|current information|news today|compare current prices)\b/i.test(prompt);
      formData.append("research", String(wantsResearch));
      formData.append("responseStyle", responseStyle);
      formData.append("language", language);
      filesToSend.forEach((file) => formData.append("files", file, file.name));
      const response = await fetch("/api/chat", { method: "POST", body: formData, signal: controller.signal });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "The assistant couldn't respond. Please try again.");
      }
      if (!response.body) throw new Error("Streaming is unavailable in this browser. Please try again.");

      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      const researchSources = new Map<string, string>();
      const searchQueries = new Set<string>();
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
          const grounding = chunk?.candidates?.[0]?.groundingMetadata;
          for (const item of grounding?.groundingChunks || []) {
            const web = item?.web;
            if (typeof web?.uri === "string" && web.uri.startsWith("https://")) {
              researchSources.set(web.uri, typeof web.title === "string" ? web.title : web.uri);
            }
          }
          for (const query of grounding?.webSearchQueries || []) {
            if (typeof query === "string") searchQueries.add(query);
          }
          const textPart = chunk?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
          if (textPart) {
            reply += textPart;
            pendingReply = reply;
            // Limit React work to one update per animation frame during token streaming.
            if (streamFrame === null) {
              streamFrame = window.requestAnimationFrame(() => {
                streamFrame = null;
                setStreamStarted(true);
                updateMessages(id, [...nextMessages, { role: "assistant", content: pendingReply }]);
              });
            }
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
      if (streamFrame !== null) {
        window.cancelAnimationFrame(streamFrame);
        streamFrame = null;
      }
      reader.releaseLock();
      reader = null;
      if (!reply.trim()) throw new Error("The assistant returned an empty response. Please try again.");
      if (researchSources.size) reply += "\n\nSources:\n" + Array.from(researchSources, ([url, title]) => `- ${title}: ${url}`).join("\n");
      updateMessages(id, [...nextMessages, { role: "assistant", content: reply }]);
      if (speakWhenDone) speakReply(reply);
    } catch (err) {
      if (streamFrame !== null) window.cancelAnimationFrame(streamFrame);
      if (reader) {
        try { await reader.cancel(); } catch { /* The stream may already be closed. */ }
      }
      const message = err instanceof Error && err.name === "AbortError"
        ? "This response took too long. Please try again."
        : err instanceof Error ? err.message : "Something went wrong.";
      setError(reply.trim()
        ? message + " Your partial response has been kept; use Retry to try again."
        : message);
      setStreamStarted(false);
      updateMessages(id, reply.trim()
        ? [...nextMessages, { role: "assistant", content: reply }]
        : nextMessages);
    } finally {
      window.clearTimeout(requestTimeout);
      setBusy(false);
      setStreamStarted(false);
    }
  }

  async function regenerateResponse(assistantIndex: number) {
    if (busy || messages[assistantIndex]?.role !== "assistant") return;
    const previousUser = messages[assistantIndex - 1];
    // Attachments are not persisted as binary data, so only regenerate text-only turns.
    if (!previousUser || previousUser.role !== "user" || previousUser.attachments?.length) {
      setError("This reply used an attachment. Please resend the file to regenerate it.");
      return;
    }
    const history = messages.slice(0, assistantIndex - 1);
    if (activeId) updateMessages(activeId, history);
    await sendMessage(previousUser.content, [], false, history);
  }

  function exportConversation() {
    if (!activeChat) return;
    const transcript = activeChat.messages.map((message) =>
      (message.role === "user" ? "You" : "XELVYQ AI") + "\n\n" + message.content
    ).join("\n\n---\n\n");
    const blob = new Blob([activeChat.title + "\n\n" + transcript], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = (activeChat.title || "xelvyq-conversation").replace(/[^a-z0-9-_]+/gi, "-").slice(0, 48) + ".md";
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input, attachments);
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    const incoming = Array.from(fileList);
    const allowed = incoming.filter((file) => /^(image\/(png|jpeg|webp|heic|heif)|application\/pdf|text\/plain|text\/csv|application\/json|audio\/(webm|mp4|mpeg|wav|ogg|aac))$/.test(file.type) || /\.(pdf|txt|md|csv|json|webm|m4a|mp4|mp3|wav|ogg|aac)$/i.test(file.name));
    if (allowed.length !== incoming.length) setError("Supported files: images, PDF, TXT, MD, CSV, JSON and audio recordings.");
    const combined = [...attachments, ...allowed];
    if (combined.length > 4) { setError("Please attach up to 4 files at a time."); return; }
    const totalBytes = combined.reduce((sum, file) => sum + file.size, 0);
    if (allowed.some((file) => file.size > 3 * 1024 * 1024) || totalBytes > 3.5 * 1024 * 1024) {
      setError("Each file must be 3 MB or smaller and all attachments together must be 3.5 MB or smaller.");
      return;
    }
    setAttachments(combined);
    setError("");
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  return (
    <main className={`shell ${appearance === "light" ? "theme-light" : ""}`}>
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : "sidebar-closed"}`}>
        <div className="brand-row">
          <div className="brand-mark"><span>X</span></div>
          {sidebarOpen && <span className="brand-name">XELVYQ<span> AI</span></span>}
          <button className="icon-button collapse-button" aria-label="Toggle sidebar" onClick={() => setSidebarOpen(!sidebarOpen)}>
            {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
          </button>
        </div>
        <button className="new-chat" onClick={newChat}><Plus size={17} /><span>New conversation</span><kbd>⌘ K</kbd></button>
        {sidebarOpen && <>
          <div className="side-label">WORKSPACE</div>
          <button className="nav-item active"><MessageSquare size={16} /> Chat</button>
          <a className="nav-item" href="/workbench"><Database size={16} /> Workspace <span className="soon">NEW</span></a>
          <a className="nav-item" href="/flow"><Workflow size={16} /> XELVYQ FLOW <span className="soon">NEW</span></a>
          
          <a className="nav-item" href="/studio"><Clapperboard size={16} /> Creative Studio <span className="soon">NEW</span></a>
          <a className="nav-item" href="/workspace/3d"><Box size={16} /> 3D Studio <span className="soon">NEW</span></a>
          <a className="nav-item" href="/projects"><FolderOpen size={16} /> My Projects</a>
          <a className="nav-item" href="/identity-card"><CreditCard size={16} /> Identity Card <span className="soon">NEW</span></a>
          <button className="nav-item" type="button" onClick={() => setMembershipOpen(true)}><Sparkles size={16} /> Subscription &amp; Plans</button>
          <div className="nav-item active" aria-label="Live internet search enabled"><Globe2 size={16} /> Web Search <span className="soon">ON</span></div>
          <div className="history-head"><span className="side-label">RECENT</span><span className="history-count">{chats.length}</span></div>
          <input className="history-search" type="search" value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} placeholder="Search conversations" aria-label="Search conversation history" />
          <div className="chat-list">
            {filteredChats.map((chat) => <button key={chat.id} className={`history-item ${activeId === chat.id ? "selected" : ""}`} onClick={() => { setActiveId(chat.id); setError(""); }}>
              <MessageSquare size={14} /><span>{chat.title}</span>
            </button>)}
            {chats.length === 0 && <p className="empty-history">Your conversations will appear here.</p>}
            {chats.length > 0 && filteredChats.length === 0 && <p className="empty-history">No matching conversations.</p>}
          </div>
          <div className="privacy-controls">
            <button className={`privacy-mode-button ${privateMode ? "enabled" : ""}`} onClick={togglePrivateMode}>
              <span>{privateMode ? "●" : "◌"}</span>{privateMode ? "Temporary mode ON" : "Turn on temporary mode"}
            </button>
            <button className="privacy-clear-button" onClick={clearSavedHistory}>Clear saved chat history</button>
            <a className="privacy-link" href="/privacy">Privacy &amp; data policy ↗</a>
          </div>
          <div className="sidebar-bottom">
            <div className="profile-avatar"><UserRound size={16} /></div>
            <div className="profile-actions">
              <div className="profile-copy"><strong>{(accountUser ? displayName : "Guest").toUpperCase()} · PROFILE</strong><span>{accountUser?.email || "Guest workspace"}</span></div>
              <button className="profile-settings-button" onClick={() => { setSettingsTab("account"); setSettingsOpen(true); }}><Settings size={14} /> Account &amp; settings</button>
            </div>
          </div>
        </>}
      </aside>

      <section className="main-panel">
        <header className="topbar">
          <div className="top-left">
            {!sidebarOpen && <button className="icon-button" aria-label="Open sidebar" onClick={() => setSidebarOpen(true)}><Menu size={19} /></button>}
            <div className="model-wrap" style={{ position: "relative" }}>
              <button className="model-picker" type="button" aria-label="AI mode selector" aria-haspopup="menu" aria-expanded={modelMenuOpen} onClick={() => setModelMenuOpen((open) => !open)}>
                <span className="model-spark"><Sparkles size={14} /></span>{model}<ChevronDown size={14} />
              </button>
              {modelMenuOpen && <div role="menu" aria-label="AI modes" style={{ position: "absolute", top: "calc(100% + 10px)", left: 0, zIndex: 100, width: 270, padding: 10, borderRadius: 16, border: "1px solid rgba(151,132,255,.35)", background: "rgba(15,16,28,.98)", boxShadow: "0 18px 48px rgba(0,0,0,.42)", backdropFilter: "blur(18px)", color: "#f7f5ff" }}>
                <div style={{ padding: "8px 10px 10px", fontSize: 11, letterSpacing: ".12em", textTransform: "uppercase", color: "#a9a3c7" }}>Choose an AI mode</div>
                <button type="button" role="menuitemradio" aria-checked="true" onClick={() => setModelMenuOpen(false)} style={{ width: "100%", display: "flex", alignItems: "center", gap: 10, padding: "11px 10px", border: "1px solid rgba(151,132,255,.3)", borderRadius: 11, background: "rgba(139,111,255,.14)", color: "inherit", textAlign: "left", cursor: "pointer" }}>
                  <Sparkles size={16} color="#b9a5ff" />
                  <span style={{ flex: 1 }}><strong style={{ display: "block", fontSize: 13 }}>XELVYQ Auto</strong><span style={{ display: "block", marginTop: 3, fontSize: 11, color: "#b9b3d0" }}>Default mode · automatic processing</span></span>
                  <span aria-hidden="true" style={{ color: "#b9a5ff" }}>✓</span>
                </button>
                <div style={{ padding: "10px 10px 4px", fontSize: 11, lineHeight: 1.5, color: "#a9a3c7" }}>Additional model and processing choices will appear here when they are supported.</div>
              </div>}
            </div>
          </div>
          <div className="top-right"><a className="share-button" href="/notifications" aria-label="Open notifications"><Bell size={14}/> Notifications</a><span className="status-dot" /> <span>BETA</span><a className="share-button" href="/flow" title="Open AI workflow builder"><Workflow size={13} /> Workflow</a><button className="share-button" type="button" onClick={() => setMembershipOpen(true)}><Sparkles size={13} /> Plans</button><a className="share-button" href="/login?mode=signup">Create free account</a><a className="share-button" href="/login">Sign in</a>{activeChat && <button className="share-button" onClick={exportConversation} title="Export this conversation as Markdown">Export <FileUp size={13} /></button>}<button className="share-button" onClick={() => { void shareApp(); }}>Invite <Share2 size={13} /></button></div>
        </header>

        <div className="conversation">
          {messages.length === 0 ? (
            <div className="welcome">
              <div className="eyebrow"><span className="eyebrow-line" /> YOUR AI WORKSPACE <span className="eyebrow-line" /></div>
              <div className="hero-symbol"><div className="symbol-orbit orbit-one" /><div className="symbol-orbit orbit-two" /><div className="symbol-core">X</div><span className="symbol-star star-one">✦</span><span className="symbol-star star-two">✧</span></div>
              <h1>Think beyond<span>.</span></h1>
              <p className="hero-subtitle">A clearer way to explore ideas, solve problems<br className="desktop-break" /> and make what comes next.</p>
              <div className="prompt-grid">
                {starterPrompts.map((item) => <button className="prompt-card" key={item.title} onClick={() => setInput(item.title + ": ")}>
                  <span className="prompt-icon">{item.icon}</span><strong>{item.title}</strong><span>{item.detail}</span>
                </button>)}
              </div>
              <section className="challenge-card" aria-labelledby="challenge-title">
                <div className="challenge-copy">
                  <span className="challenge-kicker"><Sparkles size={12} /> THIS WEEK'S CREATION CHALLENGE</span>
                  <h2 id="challenge-title">Turn one big idea into a 7-day launch plan.</h2>
                  <p>Build something small, share what you make, and invite someone to try the same prompt.</p>
                </div>
                <div className="challenge-actions">
                  <button type="button" className="challenge-start" onClick={() => setInput("Create a practical 7-day launch plan for this idea: ")}>
                    Try the challenge <ArrowUp size={14} />
                  </button>
                  <button type="button" className="challenge-share" onClick={() => void sharePrompt("Create a practical 7-day launch plan for this idea. Include daily actions, deliverables, a simple budget, and one way to measure progress.")}>
                    Share prompt <Share2 size={14} />
                  </button>
                </div>
              </section>
              <div className="welcome-note"><Sparkles size={13} /> Your ideas, accelerated by AI.</div>
              <section className="core-command-center" aria-label="XELVYQ CORE command centre">
                <div className="core-command-heading">
                  <div><span className="core-kicker"><span className={`core-state-dot ${listening || recording ? "active" : busy ? "thinking" : speaking ? "speaking" : ""}`} /> XELVYQ CORE</span><h2>Your command centre.</h2><p>A connected way to think, create and move work forward.</p></div>
                  <div className={`core-orb ${listening || recording ? "is-listening" : busy ? "is-thinking" : speaking ? "is-speaking" : ""}`} aria-hidden="true"><span /><i /><b /></div>
                </div>
                <div className="core-command-grid">
                  <button type="button" className="core-command-card" onClick={startVoiceInput}><span className="core-command-icon">◉</span><strong>{listening || recording ? "Listening now" : "Talk to CORE"}</strong><small>Speak a request naturally</small><span className="core-command-arrow">↗</span></button>
                  <button type="button" className="core-command-card" onClick={() => setInput("Help me plan my day. Ask what matters most, then organise my priorities into a realistic schedule.")}><span className="core-command-icon">⌁</span><strong>Plan my day</strong><small>Shape priorities into a clear plan</small><span className="core-command-arrow">↗</span></button>
                  <button type="button" className="core-command-card" onClick={() => setInput("Help me turn this idea into a complete project plan with milestones, tasks and next actions: ")}><span className="core-command-icon">◇</span><strong>Build an idea</strong><small>Move from concept to next steps</small><span className="core-command-arrow">↗</span></button>
                  <a className="core-command-card" href="/studio"><span className="core-command-icon">✧</span><strong>Open Creative Studio</strong><small>Continue into the creative workspace</small><span className="core-command-arrow">↗</span></a>
                </div>
                <div className="core-command-foot"><span><i /> CONTEXT-AWARE WORKSPACE</span><span>YOU STAY IN CONTROL</span></div>
              </section>
              <section className="core-personal-dashboard" aria-label="CORE personal dashboard">
                <div className="core-dashboard-heading">
                  <div><span className="core-kicker">CORE / PERSONAL DASHBOARD</span><h3>Your next move.</h3><p>A private planning space saved only in this browser.</p></div>
                  <span className="core-local-label">LOCAL ONLY</span>
                </div>
                <label className="core-dashboard-field">TODAY'S FOCUS
                  <input value={coreDailyFocus} maxLength={240} onChange={(event) => setCoreDailyFocus(event.target.value)} placeholder="What matters most today?" />
                </label>
                <div className="core-memory-panel">
                  <div className="core-memory-top"><div><strong>CORE Memory</strong><small>{coreMemoryOptIn ? "Optional memory is enabled on this device." : "Off by default. Enable it to save a note."}</small></div><button type="button" className={coreMemoryOptIn ? "core-memory-toggle on" : "core-memory-toggle"} aria-pressed={coreMemoryOptIn} onClick={() => setCoreMemoryOptIn((value) => !value)}>{coreMemoryOptIn ? "Enabled" : "Enable"}</button></div>
                  <textarea value={coreMemoryNote} maxLength={1200} disabled={!coreMemoryOptIn} onChange={(event) => setCoreMemoryNote(event.target.value)} placeholder="Add a short note CORE can include when you choose to use it in chat." rows={3} />
                  <div className="core-memory-actions"><span>{coreMemoryNote.length}/1200 · Stored on this device</span><button type="button" disabled={!coreMemoryOptIn || !coreMemoryNote.trim()} onClick={useCoreContext}>Use in chat ↗</button><button type="button" onClick={clearCoreMemory}>Clear memory</button></div>
                </div>
                <div className="core-dashboard-bottom"><span>Your focus is saved locally. CORE does not read it automatically.</span><button type="button" onClick={useCoreContext} disabled={!coreMemoryNote.trim() && !coreDailyFocus.trim()}>Bring context to chat</button></div>
              </section>
            </div>
          ) : (
            <div className="messages">
              {messages.map((message, index) => <article className={`message ${message.role}`} key={index}>
                <div className={`message-avatar ${message.role}`}>{message.role === "assistant" ? <Sparkles size={15} /> : "Y"}</div>
                <div className="message-body"><div className="message-heading"><div className="message-label">{message.role === "assistant" ? "XELVYQ AI" : "YOU"}</div>{message.role === "assistant" && <><button className="copy-reply" onClick={() => void copyReply(message.content, index)} aria-label="Copy response">{copiedIndex === index ? <Check size={13} /> : <Copy size={13} />}{copiedIndex === index ? "Copied" : "Copy"}</button><button className="copy-reply" onClick={() => speakReply(message.content)} aria-label="Read response aloud" title="Read response aloud"><Volume2 size={13} />Listen</button><button className="copy-reply" onClick={() => void shareReply(message.content)} aria-label="Share response" title="Share this response"><Share2 size={13} />Share</button><button className="copy-reply" onClick={() => void regenerateResponse(index)} disabled={busy || Boolean(messages[index - 1]?.attachments?.length)} aria-label="Regenerate response" title="Regenerate response"><Sparkles size={13} />Retry</button></>}</div>{message.attachments?.length ? <div className="sent-attachments">{message.attachments.map((name) => <span key={name}><FileUp size={13} />{name}</span>)}</div> : null}<p>{(message.role === "assistant" ? presentAssistantText(message.content) : message.content).split(/(https?:\/\/[^\s)]+)/g).map((part, partIndex) => /^https?:\/\//.test(part) ? <a key={partIndex} href={part} target="_blank" rel="noreferrer">{part}</a> : part)}</p></div>
              </article>)}
              {busy && !streamStarted && <article className="message assistant"><div className="message-avatar assistant"><Sparkles size={15} /></div><div className="message-body"><div className="message-label">XELVYQ AI</div><div className="thinking-indicator" role="status" aria-live="polite"><span className="thinking-text">XELVYQ AI is thinking</span><span className="typing" aria-hidden="true"><i /><i /><i /></span></div></div></article>}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <div className="composer-area">
          {error && <div className="error-message"><span>{error}</span><button onClick={() => setError("")}><X size={14} /></button></div>}
          <form className="composer" onSubmit={handleSubmit}>
            <input ref={filePickerRef} type="file" hidden multiple accept="image/*,audio/*,application/pdf,text/plain,text/csv,application/json,.md" onChange={(event) => { addFiles(event.target.files); event.currentTarget.value = ""; }} />
            <input ref={cameraPickerRef} type="file" hidden accept="image/*" capture="environment" onChange={(event) => { addFiles(event.target.files); event.currentTarget.value = ""; }} />
            <input ref={scanPickerRef} type="file" hidden accept="image/*,application/pdf" capture="environment" onChange={(event) => { addFiles(event.target.files); event.currentTarget.value = ""; }} />
            {attachments.length > 0 && <div className="attachment-preview">{attachments.map((file, index) => <span className="attachment-chip" key={`${file.name}-${index}`}><FileUp size={13} />{file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => setAttachments((current) => current.filter((_, i) => i !== index))}><X size={12} /></button></span>)}</div>}
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} placeholder="Ask XELVYQ anything..." rows={1} aria-label="Message XELVYQ AI" />
            <div className="composer-tools"><div className="tool-left">{<span className="research-active"><Globe2 size={13} /> Live web on</span>}<button type="button" className="tool-button" title="Upload images (up to 3 MB each) or documents" aria-label="Upload images (up to 3 MB each) or documents" onClick={() => filePickerRef.current?.click()}><Paperclip size={16} /></button><button type="button" className="tool-button" title="Take a photo" aria-label="Take a photo" onClick={() => cameraPickerRef.current?.click()}><Camera size={16} /></button><button type="button" className="tool-button" title="Scan a page or document" aria-label="Scan a page or document" onClick={() => scanPickerRef.current?.click()}><ScanLine size={16} /></button><span className="tool-divider" /><span className="composer-hint">{recording ? "Recording… tap the microphone to send" : listening ? "Listening… speak now" : "Be curious. Build something."}</span></div><div className="tool-right"><span className="keyboard-hint">↵ to send</span>{speaking && <button type="button" className="voice-control speaking" onClick={stopSpeaking} aria-label="Stop voice playback" title="Stop speaking"><VolumeX size={17} /></button>}<button type="button" className={`voice-control ${listening || recording ? "listening" : ""}`} onClick={startVoiceInput} disabled={busy} aria-label={listening || recording ? "Stop recording" : "Speak to XELVYQ"} aria-pressed={listening || recording} title={listening || recording ? "Stop recording" : "Speak to XELVYQ"}>{listening || recording ? <MicOff size={17} /> : <Mic size={17} />}</button><button className="send-button" type="submit" disabled={(!input.trim() && attachments.length === 0) || busy} aria-label="Send message"><ArrowUp size={18} /></button></div></div>
          </form>
          <div className="disclaimer"><strong>A note about AI-generated responses</strong><p>XELVYQ AI may leverage third-party AI technologies, including Google Gemini and Anthropic Claude, to deliver and enhance your experience. Responses are generated with AI and may not always be accurate. Please independently verify important information.</p><p>Your privacy matters. Avoid sharing sensitive or confidential information. <a href="/privacy">Privacy Policy</a></p></div>
        </div>
      </section>
      {membershipOpen && (
        <div className="membership-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) { setMembershipOpen(false); try { window.localStorage.setItem("xelvyq-membership-intro-dismissed-v1", "1"); } catch {} } }}>
          <section className="membership-dialog" role="dialog" aria-modal="true" aria-labelledby="membership-title">
            <button className="membership-close" type="button" aria-label="Close membership offer" onClick={() => { setMembershipOpen(false); try { window.localStorage.setItem("xelvyq-membership-intro-dismissed-v1", "1"); } catch {} }}><X size={18} /></button>
            <div className="membership-kicker"><Sparkles size={13} /> YOUR NEXT LEVEL STARTS HERE</div>
            <div className="membership-mark">X</div>
            <h2 id="membership-title">Make more possible<br/><span>with XELVYQ AI.</span></h2>
            <p className="membership-intro">Choose the workspace that matches your ambition. Start free, then upgrade when you're ready.</p>
            <div className="membership-offers">
              <article className="membership-offer">
                <span className="membership-tier">FREE</span>
                <strong>₹0 <small>/ month</small></strong>
                <span className="membership-feature">Explore AI chat and get started</span>
              </article>
              <article className="membership-offer membership-offer-featured">
                <span className="membership-tier">PRO · MOST POPULAR</span>
                <strong>₹499 <small>/ month</small></strong>
                <span className="membership-feature">More room for everyday work</span>
              </article>
              <article className="membership-offer">
                <span className="membership-tier">ULTRA</span>
                <strong>₹999 <small>/ month</small></strong>
                <span className="membership-feature">Higher usage for ambitious creators</span>
              </article>
            </div>
            <a className="membership-primary" href="/pricing">Explore membership plans <span>↗</span></a>
            <button className="membership-secondary" type="button" onClick={() => { setMembershipOpen(false); try { window.localStorage.setItem("xelvyq-membership-intro-dismissed-v1", "1"); } catch {} }}>Continue with free AI</button>
            <p className="membership-footnote">Paid plans are available through secure checkout. Sign in or create an account to subscribe.</p>
          </section>
        </div>
      )}
      {settingsOpen && (
        <div className="settings-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSettingsOpen(false); }}>
          <section className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="settings-title">
            <header className="settings-header">
              <div><span className="settings-kicker">XELVYQ AI WORKSPACE</span><h2 id="settings-title">Settings</h2></div>
              <button className="settings-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={19} /></button>
            </header>
            <div className="settings-layout">
              <nav className="settings-nav" aria-label="Settings sections">
                <button className={settingsTab === "account" ? "selected" : ""} onClick={() => setSettingsTab("account")}><User size={16} /> Account</button>
                <button className={settingsTab === "general" ? "selected" : ""} onClick={() => setSettingsTab("general")}><Settings size={16} /> General</button>
                <button className={settingsTab === "personalization" ? "selected" : ""} onClick={() => setSettingsTab("personalization")}><Palette size={16} /> Personalization</button>
                <button className={settingsTab === "data" ? "selected" : ""} onClick={() => setSettingsTab("data")}><ShieldCheck size={16} /> Data controls</button>
                <button className={settingsTab === "about" ? "selected" : ""} onClick={() => setSettingsTab("about")}><Info size={16} /> About</button>
              </nav>
              <div className="settings-content">
                {settingsTab === "account" && <>
                  <div className="settings-section-title">Your account</div>
                  <div className="account-card"><div className="account-avatar"><UserRound size={23} /></div><div><strong>{accountUser ? displayName || "Your account" : "Guest"}</strong><span>{accountUser?.email || "No account signed in"}</span></div><span className="guest-pill">{accountUser ? "ACCOUNT" : "GUEST"}</span></div>
                  {accountUser ? <>
                    <div className="settings-info-row"><span>Email address</span><strong>{accountUser.email || "Not available"}</strong></div>
                    <label className="settings-field">Display name<input value={displayName} maxLength={32} onChange={(event) => setDisplayName(event.target.value)} placeholder="Your name" /></label>
                    <label className="settings-field">Phone number (optional)<input type="tel" value={phoneInput} maxLength={24} onChange={(event) => setPhoneInput(event.target.value)} placeholder="+91 98765 43210" /></label>
                    <p className="settings-note">Phone numbers are optional profile details and are not verified by SMS. Email verification is used for email/password sign-up.</p>
                    <button className="settings-action" disabled={accountBusy} onClick={() => void saveAccountDetails()}>{accountBusy ? "Saving…" : "Save account details"}</button>
                    {accountMessage && <p className="settings-note" role="status">{accountMessage}</p>}
                    <div className="settings-info-row"><span>Workspace access</span><strong>Signed in</strong></div>
                    <div className="settings-info-row"><span>Chat history</span><strong>{cloudHistory ? "Synced to account" : "Browser storage"}</strong></div>
                    <div className="settings-control-card danger"><div><strong>Deactivate account</strong><span>Temporarily disable access. You can reactivate later.</span></div><button className="settings-action danger-button" disabled={accountBusy} onClick={() => void changeAccountStatus("deactivate")}>Deactivate</button></div>
                    <div className="settings-control-card danger"><div><strong>Delete account</strong><span>Permanently delete your sign-in account. This cannot be undone.</span></div><button className="settings-action danger-button" disabled={accountBusy} onClick={() => void changeAccountStatus("delete")}>Delete</button></div>
                  </> : <><p className="settings-note">Sign in or create an account to manage your email, profile and account status.</p><a className="settings-about-link" href="/login">Sign in / Create account ↗</a></>}
                </>}
                {settingsTab === "general" && <>
                  <div className="settings-section-title">General preferences</div>
                  <label className="settings-field">Appearance<select value={appearance} onChange={(event) => setAppearance(event.target.value as "dark" | "light" | "system")}><option value="dark">Dark</option><option value="light">Light</option><option value="system">Use device setting</option></select></label>
                  <label className="settings-field">Language<select value={language} onChange={(event) => setLanguage(event.target.value)}><option>English</option><option>Hindi</option><option>Kannada</option><option>Spanish</option><option>French</option></select></label>
                  <p className="settings-note">Language is a saved preference. The interface is currently available in English.</p>
                </>}
                {settingsTab === "personalization" && <>
                  <div className="settings-section-title">Personalization</div>
                  <label className="settings-field">Preferred response style<select value={responseStyle} onChange={(event) => setResponseStyle(event.target.value)}><option>Balanced</option><option>Concise</option><option>Detailed</option><option>Friendly</option><option>Professional</option></select></label>
                  <p className="settings-note">This preference is stored in this browser. It is not yet connected to an account-wide memory or AI instruction system.</p>
                  <div className="settings-info-row"><span>Saved display name</span><strong>{displayName || "Guest"}</strong></div>
                </>}
                {settingsTab === "data" && <>
                  <div className="settings-section-title">Data controls</div>
                  <div className="settings-control-card"><div><strong>Temporary mode</strong><span>Chats created while enabled are not added to saved browser history.</span></div><button className={privateMode ? "settings-toggle on" : "settings-toggle"} onClick={togglePrivateMode} aria-pressed={privateMode}>{privateMode ? "On" : "Off"}</button></div>
                  <div className="settings-control-card"><div><strong>Export conversations</strong><span>Download the conversations saved in this browser as a JSON file.</span></div><button className="settings-action" onClick={() => { const blob = new Blob([JSON.stringify(chats, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "xelvyq-chat-history.json"; link.click(); URL.revokeObjectURL(url); }}><Download size={14} /> Export</button></div>
                  <div className="settings-control-card danger"><div><strong>Clear saved chat history</strong><span>Remove locally saved conversations from this browser.</span></div><button className="settings-action danger-button" onClick={() => { if (window.confirm("Clear all saved conversations from this browser?")) clearSavedHistory(); }}>Clear</button></div>
                  <p className="settings-note">Clearing local history does not delete data already processed by an AI provider. See the <a href="/privacy">Privacy &amp; data policy</a>.</p>
                </>}
                {settingsTab === "about" && <>
                  <div className="settings-section-title">About XELVYQ AI</div>
                  <div className="about-brand"><div className="brand-mark"><span>X</span></div><div><strong>XELVYQ AI</strong><span>Think beyond.</span></div></div>
                  <div className="settings-info-row"><span>Product</span><strong>AI workspace</strong></div>
                  <div className="settings-info-row"><span>Release channel</span><strong>Beta</strong></div>
                  <div className="settings-info-row"><span>AI services</span><strong>Gemini · Claude fallback</strong></div>
                  <a className="settings-about-link" href="/privacy">Privacy &amp; data policy ↗</a>
                  <p className="settings-note">XELVYQ AI is an independent AI workspace. It is not affiliated with or endorsed by OpenAI or ChatGPT.</p>
                </>}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
