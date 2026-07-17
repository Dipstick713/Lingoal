// Text-to-speech via the browser's Web Speech API (bonus: audio).
//
// Voices load asynchronously, so a naive speak() on the first click often
// selects no voice and stays silent. We preload/cache voices and retry once
// they're ready. If the OS has no voices installed (common on Linux), callers
// can fall back to the synthesized sound effects in `sfx.ts`.

let cachedVoices: SpeechSynthesisVoice[] = [];

function loadVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  cachedVoices = window.speechSynthesis.getVoices();
}

if (typeof window !== "undefined" && "speechSynthesis" in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = loadVoices;
}

export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

/** True only once at least one voice is actually installed. */
export function ttsHasVoices() {
  return ttsSupported() && (cachedVoices.length > 0 || window.speechSynthesis.getVoices().length > 0);
}

export function speak(text: string, lang = "es-ES", onEnd?: () => void) {
  if (!text) {
    onEnd?.();
    return;
  }

  // No OS voices (e.g. Linux without a speech engine)? Use the bundled offline
  // engine so exercise audio still works everywhere.
  if (!ttsSupported() || !ttsHasVoices()) {
    void import("./mespeakTts").then((m) => m.speakOffline(text, lang));
    // meSpeak has no reliable "ended" event; approximate for UI pulse timing.
    if (onEnd) setTimeout(onEnd, Math.min(4000, 700 + text.length * 70));
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const run = () => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.9;
    const voices = cachedVoices.length ? cachedVoices : synth.getVoices();
    const voice =
      voices.find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(lang.toLowerCase())) ??
      voices.find((v) => v.lang.toLowerCase().startsWith(lang.slice(0, 2)));
    if (voice) utter.voice = voice;
    if (onEnd) utter.onend = onEnd;
    synth.speak(utter);
    // Chrome sometimes leaves the queue paused; nudging resume fixes it.
    setTimeout(() => synth.resume(), 60);
  };

  // If voices aren't loaded yet, wait one tick for them.
  if (!cachedVoices.length && !synth.getVoices().length) {
    setTimeout(() => {
      loadVoices();
      run();
    }, 120);
  } else {
    run();
  }
}
