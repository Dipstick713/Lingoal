// Text-to-speech via the browser's Web Speech API (bonus: audio).
// Falls back silently when unsupported so exercises never break.

export function speak(text: string, lang = "es-ES") {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = lang;
  utter.rate = 0.9;
  // Prefer a matching-language voice when one is installed.
  const voice = window.speechSynthesis
    .getVoices()
    .find((v) => v.lang.startsWith(lang.slice(0, 2)));
  if (voice) utter.voice = voice;
  window.speechSynthesis.speak(utter);
}

export function ttsSupported() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}
