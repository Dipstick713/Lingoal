// Entry bundled by esbuild into public/mespeak/mespeak.bundle.js.
// Turbopack can't parse meSpeak's large emscripten module, so we pre-bundle it
// into a standalone browser script that the app loads at runtime on demand.
//
// Rebuild with:  npm run build:mespeak
import meSpeak from "mespeak";
import config from "mespeak/src/mespeak_config.json";
import esVoice from "mespeak/voices/es.json";

meSpeak.loadConfig(config);
meSpeak.loadVoice(esVoice);
window.meSpeak = meSpeak;
