"use client";

/**
 * Generated offline audio (Web Audio API), voice (Web Speech API),
 * and vibration (silent skip when unsupported, e.g., iOS Safari).
 * Includes short deduplication guards to prevent double sounds on ghost taps.
 */

let audioCtx: AudioContext | null = null;
let lastClickAt = 0;
let lastChimeAt = 0;
let lastSpeakAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {
      // ignore autoplay block
    });
  }
  return audioCtx;
}

export function playAddClick(): void {
  const nowMs = Date.now();
  if (nowMs - lastClickAt < 45) return;
  lastClickAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.045);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.075, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.055);
  } catch {
    // ignore audio errors
  }
}

export function playExerciseDoneChime(): void {
  const nowMs = Date.now();
  if (nowMs - lastChimeAt < 180) return;
  lastChimeAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const t = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 crisp pleasant chime
    notes.forEach((freq, i) => {
      const start = t + i * 0.095;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
    // ignore audio errors
  }
}

export function speakTrainingComplete(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const nowMs = Date.now();
  if (nowMs - lastSpeakAt < 1200) return;
  lastSpeakAt = nowMs;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance("Daily training complete");
    utterance.lang = "en-US";
    utterance.rate = 1;
    utterance.pitch = 1;
    window.speechSynthesis.speak(utterance);
  } catch {
    // skip silently if unavailable
  }
}

export function vibratePattern(pattern: number | number[]): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // skip silently on unsupported browsers (e.g., iOS Safari)
  }
}
