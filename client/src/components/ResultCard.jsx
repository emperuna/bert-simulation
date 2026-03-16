// src/components/ResultCard.jsx
// Primary Sentiment Card with custom SVG stickers.

import EmotionStickers from "./EmotionStickers";

const COLOR_MAP = {
  joy: "text-yellow-500",
  sadness: "text-blue-500",
  anger: "text-red-500",
  fear: "text-purple-500",
  shame: "text-pink-500",
  disgust: "text-emerald-500",
  guilt: "text-orange-500",
};

export default function ResultCard({ result, status }) {
  if (!result) {
    return (
      <section className="md:col-span-5 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm flex flex-col justify-center items-center text-center relative overflow-hidden min-h-[400px]">
        <div className="absolute -top-10 -right-10 opacity-[0.03] rotate-12">
          <span className="material-symbols-outlined text-[200px]">sentiment_neutral</span>
        </div>
        <p className="text-xs text-slate-500 uppercase tracking-[0.2em] font-black mb-6">Primary Result</p>
        <div className="w-32 h-32 mb-4 opacity-20 bg-slate-200 dark:bg-slate-700 rounded-full flex items-center justify-center">
           <span className="text-4xl">?</span>
        </div>
        <h3 className="text-3xl font-black text-slate-700 mt-2 mb-1">NO DATA</h3>
        <p className="text-slate-500 font-medium italic">Run an analysis to see results</p>
      </section>
    );
  }

  const { predicted_label, confidence } = result;
  const colorClass = COLOR_MAP[predicted_label] || "text-primary";

  return (
    <section className="md:col-span-5 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm flex flex-col justify-center items-center text-center relative overflow-hidden">
      <div className="absolute -top-10 -right-10 opacity-[0.03] rotate-12">
        <span className="material-symbols-outlined text-[200px]">sentiment_very_satisfied</span>
      </div>
      <p className="text-xs text-slate-500 uppercase tracking-[0.2em] font-black mb-6">Primary Result</p>
      
      <div className="relative mb-4">
        <EmotionStickers emotion={predicted_label} />
        <div className="absolute -bottom-2 -right-2 bg-emerald-500 text-[10px] font-bold px-3 py-1 rounded-full text-white shadow-lg z-20 border-2 border-white dark:border-card-dark">
          {(confidence * 100).toFixed(1)}%
        </div>
      </div>

      <h3 className={`text-5xl font-black ${colorClass} mt-2 mb-1 uppercase tracking-tight`}>{predicted_label}</h3>
      <p className="text-slate-400 font-medium">
        {confidence > 0.8 ? "Highly Confident" : "Moderate Confidence"}
      </p>

      <div className="mt-8 grid grid-cols-2 gap-3 w-full max-w-[280px]">
        <div className="px-4 py-2 rounded-2xl bg-primary/5 border border-primary/20">
          <p className="text-[10px] text-slate-500 uppercase font-bold">BERT Acc</p>
          <p className="text-xl font-bold text-primary">{status?.model_loaded ? "92%" : "--"}</p>
        </div>
        <div className="px-4 py-2 rounded-2xl bg-slate-800/30 border border-slate-700">
          <p className="text-[10px] text-slate-500 uppercase font-bold text-slate-400 leading-tight">Confidence Score</p>
          <p className="text-xl font-bold text-slate-300">{confidence.toFixed(2)}</p>
        </div>
      </div>
    </section>
  );
}
