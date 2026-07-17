// Small inline SVG icons for gamification stats. Inline (not an icon font) so
// they inherit currentColor and stay crisp at any size.

export function HeartIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 21s-7.5-4.9-10-9.3C.3 8.4 1.8 4.5 5.4 4.5c2 0 3.4 1.2 4.6 2.7C11.2 5.7 12.6 4.5 14.6 4.5c3.6 0 5.1 3.9 3.4 7.2C19.5 16.1 12 21 12 21z" />
    </svg>
  );
}

export function GemIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M6 2h12l4 6-10 14L2 8l4-6zm.5 2L4 7.6 12 18l8-10.4L17.5 4h-11z" />
      <path d="M8 8h8l-4 8-4-8z" opacity="0.6" />
    </svg>
  );
}

export function FlameIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2c1 3-1 5-2.5 6.5C8 10 7 11.5 7 13.5 7 17 9.5 20 12.5 20S18 17 18 13.5c0-2.2-1-4-2.5-5.5C14 6.5 13.5 5 14 3c-1 .5-2 1.5-2.5 3C11 5 11.5 3 12 2z" />
    </svg>
  );
}

export function BoltIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
    </svg>
  );
}

export function CrownIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M2 8l4 3 6-7 6 7 4-3-2 12H4L2 8z" />
    </svg>
  );
}

export function LockIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M6 10V7a6 6 0 1112 0v3h1a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2v-8a2 2 0 012-2h1zm2 0h8V7a4 4 0 10-8 0v3z" />
    </svg>
  );
}

export function CheckIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor"
      strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 13l4 4L19 7" />
    </svg>
  );
}

export function StarIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2l3 6.5 7 .6-5.3 4.6 1.6 6.9L12 17.3 5.7 20.6 7.3 13.7 2 9.1l7-.6L12 2z" />
    </svg>
  );
}

export function SpeakerIcon({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M4 9v6h4l5 5V4L8 9H4zm12.5 3a4.5 4.5 0 00-2.5-4v8a4.5 4.5 0 002.5-4zM14 2.2v2.1a7 7 0 010 13.4v2.1a9 9 0 000-17.6z" />
    </svg>
  );
}
