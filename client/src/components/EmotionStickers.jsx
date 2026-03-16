// src/components/EmotionStickers.jsx
// Flat, clean SVG stickers for each emotion class.
// Removed unnecessary animations, shadows, and complex gradients.

const STICKERS = {
  joy: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#facc15" stroke="white" strokeWidth="4" />
      <circle cx="35" cy="42" r="5" fill="#422006" />
      <circle cx="65" cy="42" r="5" fill="#422006" />
      <path d="M30 62 Q50 82 70 62" fill="none" stroke="#422006" strokeWidth="6" strokeLinecap="round" />
    </svg>
  ),
  sadness: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#60a5fa" stroke="white" strokeWidth="4" />
      <circle cx="35" cy="45" r="4" fill="#1e3a8a" />
      <circle cx="65" cy="45" r="4" fill="#1e3a8a" />
      <path d="M35 72 Q50 58 65 72" fill="none" stroke="#1e3a8a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="35" cy="55" r="4" fill="#bfdbfe" />
    </svg>
  ),
  anger: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#f87171" stroke="white" strokeWidth="4" />
      <path d="M30 38 L45 45" stroke="#450a0a" strokeWidth="5" strokeLinecap="round" />
      <path d="M70 38 L55 45" stroke="#450a0a" strokeWidth="5" strokeLinecap="round" />
      <circle cx="35" cy="55" r="4" fill="#450a0a" />
      <circle cx="65" cy="55" r="4" fill="#450a0a" />
      <path d="M35 75 Q50 68 65 75" fill="none" stroke="#450a0a" strokeWidth="6" strokeLinecap="round" />
    </svg>
  ),
  fear: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#c084fc" stroke="white" strokeWidth="4" />
      <circle cx="35" cy="45" r="7" fill="white" />
      <circle cx="65" cy="45" r="7" fill="white" />
      <circle cx="35" cy="45" r="3" fill="black" />
      <circle cx="65" cy="45" r="3" fill="black" />
      <rect x="38" y="68" width="24" height="8" rx="4" fill="#4c1d95" />
    </svg>
  ),
  shame: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#f472b6" stroke="white" strokeWidth="4" />
      <circle cx="28" cy="58" r="8" fill="#fbcfe8" />
      <circle cx="72" cy="58" r="8" fill="#fbcfe8" />
      <circle cx="35" cy="45" r="3" fill="#500724" />
      <circle cx="65" cy="45" r="3" fill="#500724" />
      <path d="M42 68 Q50 72 58 68" fill="none" stroke="#500724" strokeWidth="4" strokeLinecap="round" />
    </svg>
  ),
  disgust: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#4ade80" stroke="white" strokeWidth="4" />
      <path d="M32 42 L42 45" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
      <path d="M68 42 L58 45" stroke="#052e16" strokeWidth="4" strokeLinecap="round" />
      <path d="M35 75 Q50 60 65 75" fill="none" stroke="#052e16" strokeWidth="6" strokeLinecap="round" />
    </svg>
  ),
  guilt: (
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <circle cx="50" cy="50" r="45" fill="#fb923c" stroke="white" strokeWidth="4" />
      <path d="M35 45 L42 45" stroke="#431407" strokeWidth="4" strokeLinecap="round" />
      <path d="M58 45 L65 45" stroke="#431407" strokeWidth="4" strokeLinecap="round" />
      <path d="M42 72 Q50 75 58 72" fill="none" stroke="#431407" strokeWidth="4" strokeLinecap="round" />
    </svg>
  )
};

export default function EmotionStickers({ emotion, className = "" }) {
  return (
    <div className={`w-32 h-32 flex items-center justify-center ${className}`}>
      {STICKERS[emotion] || STICKERS.joy}
    </div>
  );
}
