"use client";

import { motion } from "framer-motion";
import { useRef, useState } from "react";

import { speak } from "@/lib/tts";
import { SpeakerIcon } from "./Icons";

// Tappable speaker that reads text aloud and visibly pulses while speaking, so
// the audio feature is discoverable even before sound plays.
export function SpeakerButton({
  text,
  lang = "es-ES",
  variant = "inline",
  onClick,
}: {
  text: string;
  lang?: string;
  variant?: "inline" | "block";
  onClick?: (e: React.MouseEvent) => void;
}) {
  const [speaking, setSpeaking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const play = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.(e);
    setSpeaking(true);
    if (timer.current) clearTimeout(timer.current);
    // Fallback in case onend never fires (e.g. no installed voices).
    timer.current = setTimeout(() => setSpeaking(false), 2500);
    speak(text, lang, () => {
      if (timer.current) clearTimeout(timer.current);
      setSpeaking(false);
    });
  };

  if (variant === "block") {
    return (
      <motion.button
        onClick={play}
        aria-label="Play audio"
        className="duo-btn duo-btn-blue w-fit px-8 py-6"
        animate={speaking ? { scale: [1, 1.08, 1] } : { scale: 1 }}
        transition={speaking ? { repeat: Infinity, duration: 0.6 } : {}}
      >
        <SpeakerIcon className="h-8 w-8" />
      </motion.button>
    );
  }

  return (
    <motion.button
      onClick={play}
      aria-label="Play audio"
      className="text-macaw"
      animate={speaking ? { scale: [1, 1.25, 1] } : { scale: 1 }}
      transition={speaking ? { repeat: Infinity, duration: 0.5 } : {}}
    >
      <SpeakerIcon className="h-5 w-5" />
    </motion.button>
  );
}
