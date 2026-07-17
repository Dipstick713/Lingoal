// Sound effects synthesized with the Web Audio API.
//
// Unlike speech synthesis (which needs OS voices that may be absent, e.g. on
// Linux), oscillator-based tones play on every modern browser with no assets
// and no dependencies. These give the app its "juicy" Duolingo feedback.

let ctx: AudioContext | null = null;

function audioCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  // Browsers start the context suspended until a user gesture; resume on use.
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

const KEY = "sfx-enabled";
export function sfxEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(KEY) !== "off";
}
export function setSfxEnabled(on: boolean) {
  if (typeof window !== "undefined") localStorage.setItem(KEY, on ? "on" : "off");
}

/** Play a single tone. */
function tone(
  ac: AudioContext,
  freq: number,
  startAt: number,
  duration: number,
  type: OscillatorType = "sine",
  peak = 0.18
) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  // Quick attack, smooth exponential release — avoids clicks.
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + 0.02);
}

export function playTap() {
  if (!sfxEnabled()) return;
  const ac = audioCtx();
  if (!ac) return;
  tone(ac, 320, ac.currentTime, 0.06, "triangle", 0.08);
}

export function playCorrect() {
  if (!sfxEnabled()) return;
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  // Bright rising two-note "ding".
  tone(ac, 660, t, 0.12, "sine", 0.16);
  tone(ac, 990, t + 0.09, 0.18, "sine", 0.16);
}

export function playWrong() {
  if (!sfxEnabled()) return;
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  // Low descending "buzz".
  tone(ac, 200, t, 0.18, "sawtooth", 0.12);
  tone(ac, 150, t + 0.12, 0.2, "sawtooth", 0.12);
}

export function playComplete() {
  if (!sfxEnabled()) return;
  const ac = audioCtx();
  if (!ac) return;
  const t = ac.currentTime;
  // Triumphant C–E–G–C arpeggio.
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(ac, f, t + i * 0.11, 0.22, "triangle", 0.16)
  );
}
