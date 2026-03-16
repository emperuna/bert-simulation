// src/App.jsx
// Root component. Manages global state and composes the main bento grid layout.

import { useEffect, useState, useCallback } from "react";
import { getStatus } from "./api/client";
import StatusBadge from "./components/StatusBadge";
import TrainPanel from "./components/TrainPanel";
import PredictForm from "./components/PredictForm";
import ResultCard from "./components/ResultCard";
import MetricsPanel from "./components/MetricsPanel";

export default function App() {
  const [status, setStatus] = useState(null);
  const [prediction, setPrediction] = useState(null);

  const refreshStatus = useCallback(async () => {
    try {
      const s = await getStatus();
      setStatus(s);
    } catch {
      setStatus(null);
    }
  }, []);

  useEffect(() => {
    refreshStatus();
    const id = setInterval(refreshStatus, 5000);
    return () => clearInterval(id);
  }, [refreshStatus]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 py-10">
      {/* Header Section */}
      <header className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-primary">BERT Emotion Classifier</h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1 text-sm">fine-tuning bert-base-uncased on an emotion dataset</p>
        </div>
        <StatusBadge status={status} />
      </header>

      {/* Bento Grid Container */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Train Model Card */}
        <TrainPanel onTrainComplete={refreshStatus} status={status} />
        
        {/* Primary Sentiment Card */}
        <ResultCard result={prediction} status={status} />

        {/* Predict Emotion Card */}
        <PredictForm
          onResult={setPrediction}
          disabled={!status?.model_loaded || status?.is_training}
        />

        {/* Emotion Distribution & Radar */}
        <MetricsPanel status={status} result={prediction} />

        {/* Confidence Trend Card */}
        <section className="md:col-span-8 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm overflow-hidden relative">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary">timeline</span>
              <h2 className="text-xl font-bold">Confidence Trend</h2>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500 font-bold uppercase tracking-tight">Avg. Confidence</p>
              <p className="text-2xl font-black text-primary">0.89</p>
            </div>
          </div>
          <div className="h-32 w-full relative">
            <svg className="w-full h-full preserve-3d" preserveAspectRatio="none" viewBox="0 0 400 100">
              <defs>
                <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="#6467f2" stopOpacity="0.3"></stop>
                  <stop offset="100%" stopColor="#6467f2" stopOpacity="0"></stop>
                </linearGradient>
              </defs>
              <path d="M0 80 Q 40 70, 80 85 T 160 60 T 240 75 T 320 40 T 400 30 V 100 H 0 Z" fill="url(#chartGradient)"></path>
              <path className="stroke-primary" d="M0 80 Q 40 70, 80 85 T 160 60 T 240 75 T 320 40 T 400 30" fill="none" strokeLinecap="round" strokeWidth="3"></path>
              <circle className="fill-primary" cx="0" cy="80" r="3"></circle>
              <circle className="fill-primary" cx="80" cy="85" r="3"></circle>
              <circle className="fill-primary" cx="160" cy="60" r="3"></circle>
              <circle className="fill-primary" cx="240" cy="75" r="3"></circle>
              <circle className="fill-primary" cx="320" cy="40" r="3"></circle>
              <circle className="fill-white dark:fill-primary stroke-primary stroke-2" cx="400" cy="30" r="5"></circle>
            </svg>
            <div className="absolute inset-0 flex items-end justify-between px-2 pt-4 text-[10px] font-bold text-slate-500/50 pointer-events-none">
              <span>P-5</span>
              <span>P-4</span>
              <span>P-3</span>
              <span>P-2</span>
              <span>P-1</span>
              <span className="text-primary">LATEST</span>
            </div>
          </div>
        </section>

        {/* Model Specs */}
        <section className="md:col-span-4 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm flex flex-col justify-between">
          <div className="flex items-center gap-2 mb-4">
            <span className="material-symbols-outlined text-slate-400">info</span>
            <h2 className="text-lg font-bold text-slate-400">Environment</h2>
          </div>
          <div className="space-y-3">
            {[
              { label: "Latency", value: "142ms" },
              { label: "VRAM", value: "Optimal", color: "text-emerald-400" },
              { label: "Framework", value: "PyTorch 2.0" }
            ].map(spec => (
              <div key={spec.label} className="flex justify-between items-center p-3 rounded-2xl bg-slate-50 dark:bg-background-dark border border-slate-100 dark:border-border-dark">
                <span className="text-xs font-bold text-slate-500 uppercase">{spec.label}</span>
                <span className={`text-sm font-bold ${spec.color || ""}`}>{spec.value}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <footer className="mt-16 text-center text-slate-500 text-sm">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-slate-200 dark:border-border-dark bg-white dark:bg-card-dark">
          <span className="w-1 h-1 rounded-full bg-primary"></span>
          <p>© 2024 Emotion AI Research Lab</p>
          <span className="mx-2 text-slate-700">•</span>
          <p>Powered by Transformers</p>
        </div>
      </footer>
    </div>
  );
}
