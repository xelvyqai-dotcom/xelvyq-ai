"use client";

import { useRef, useState } from "react";

export default function SirenDemo() {
  const [ringing, setRinging] = useState(false);
  const [seconds, setSeconds] = useState(10);
  const audioRef = useRef<{ ctx: AudioContext; osc: OscillatorNode; gain: GainNode; timer: number; tick: number } | null>(null);

  function stop() {
    const sound = audioRef.current;
    if (sound) {
      window.clearInterval(sound.timer);
      window.clearInterval(sound.tick);
      try { sound.gain.gain.setTargetAtTime(0, sound.ctx.currentTime, 0.04); sound.osc.stop(sound.ctx.currentTime + 0.15); } catch {}
      void sound.ctx.close();
      audioRef.current = null;
    }
    setRinging(false);
    setSeconds(10);
  }

  async function start() {
    if (ringing) return;
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    await ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.value = 720;
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.setTargetAtTime(0.18, ctx.currentTime, 0.025);
    let high = true;
    const tick = window.setInterval(() => {
      high = !high;
      osc.frequency.setTargetAtTime(high ? 960 : 620, ctx.currentTime, 0.08);
    }, 420);
    let remaining = 10;
    setRinging(true);
    setSeconds(remaining);
    const timer = window.setInterval(() => {
      remaining -= 1;
      setSeconds(remaining);
      if (remaining <= 0) stop();
    }, 1000);
    audioRef.current = { ctx, osc, gain, timer, tick };
  }

  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "32px 20px", fontFamily: "Arial,sans-serif" }}>
      <section style={{ maxWidth: 620, margin: "0 auto", border: "1px solid #58323b", background: "linear-gradient(145deg,#241017,#11121d 65%)", borderRadius: 24, padding: "clamp(24px,5vw,42px)", textAlign: "center" }}>
        <a href="/founder/portal" style={{ color: "#c1b5ff", textDecoration: "none", display: "block", textAlign: "left" }}>← Founder Portal</a>
        <div style={{ fontSize: 54, marginTop: 34 }} aria-hidden="true">🚨</div>
        <p style={{ color: "#ff9b9b", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>FOUNDER SECURITY · AUDIO TEST</p>
        <h1 style={{ fontSize: "clamp(30px,7vw,46px)", margin: "12px 0" }}>Security Siren Demo</h1>
        <p style={{ color: "#c8c8d5", lineHeight: 1.7 }}>A 10-second sound check on this device. Keep this page open and turn up your iPhone media volume before starting.</p>
        <div style={{ border: "1px solid #61323a", background: "#180e15", borderRadius: 16, padding: 22, margin: "28px 0" }}>
          <div style={{ color: ringing ? "#ff7777" : "#a8a8b8", fontSize: 13, fontWeight: 800 }}>{ringing ? "DEMO SIREN ACTIVE" : "DEMO STANDBY"}</div>
          <div style={{ fontSize: 52, fontWeight: 800, margin: "8px 0", fontVariantNumeric: "tabular-nums" }}>{ringing ? seconds : "10"}<span style={{ fontSize: 16, color: "#a8a8b8" }}> sec</span></div>
          <div style={{ height: 5, borderRadius: 9, background: "#39232b", overflow: "hidden" }}><div style={{ height: "100%", width: ringing ? ((10-seconds)*10)+"%" : "0%", background: "#ff555d", transition: "width .8s linear" }} /></div>
        </div>
        {!ringing ? <button onClick={start} style={{ width: "100%", padding: 17, border: 0, borderRadius: 13, background: "#d52e3e", color: "white", fontWeight: 900, fontSize: 16 }}>▶ RING 10-SECOND DEMO</button> : <button onClick={stop} style={{ width: "100%", padding: 17, border: "1px solid #ff7b82", borderRadius: 13, background: "#34141b", color: "white", fontWeight: 900, fontSize: 16 }}>STOP SIREN</button>}
        <p style={{ color: "#9999aa", fontSize: 12, lineHeight: 1.65, marginTop: 22 }}>Demo only — this does not detect or report a real security incident. Audio plays only after you tap Start while this page is open. iPhone silent mode, browser restrictions, and media volume may affect playback. It cannot ring while the site is closed or send an emergency alert by itself.</p>
      </section>
    </main>
  );
}
