// Offline, in-browser text-to-speech fallback using meSpeak (an espeak port).
//
// Used only when the browser has no OS speech voices (common on Linux). The
// engine is pre-bundled to /public/mespeak/mespeak.bundle.js (Turbopack can't
// parse the raw emscripten module) and loaded lazily on first use, so it never
// costs anything for users whose system already has voices.

type MeSpeak = {
  speak: (text: string, opts?: Record<string, unknown>) => void;
  isConfigLoaded?: () => boolean;
};

declare global {
  interface Window {
    meSpeak?: MeSpeak;
  }
}

let loaderPromise: Promise<MeSpeak | null> | null = null;

function loadEngine(): Promise<MeSpeak | null> {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.meSpeak) return Promise.resolve(window.meSpeak);
  if (!loaderPromise) {
    loaderPromise = new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "/mespeak/mespeak.bundle.js";
      script.async = true;
      script.onload = () => resolve(window.meSpeak ?? null);
      script.onerror = () => resolve(null);
      document.head.appendChild(script);
    });
  }
  return loaderPromise;
}

/** Speak text with the offline engine. Returns true if playback started. */
export async function speakOffline(text: string, _lang = "es-ES"): Promise<boolean> {
  const engine = await loadEngine();
  if (!engine) return false;
  try {
    engine.speak(text, { voice: "es", speed: 165, amplitude: 100 });
    return true;
  } catch (err) {
    console.warn("Offline TTS failed:", err);
    return false;
  }
}
