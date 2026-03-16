// src/components/MetricsPanel.jsx
// Emotion Distribution & Radar (Interactive).

import { useState } from "react";

const RADAR_DATA = {
  prediction: {
    points: "50,10 75,30 85,50 65,75 50,85 35,75 15,50",
    label: "Profile"
  },
  user: {
    points: "50,25 65,40 70,50 60,65 50,70 40,65 30,50",
    label: "History"
  },
  global: {
    points: "50,35 55,45 60,50 55,55 50,60 45,55 40,50",
    label: "Global"
  }
};

const EMOTIONS = [
  { id: "joy", name: "Joy", color: "bg-yellow-400", text: "text-yellow-400" },
  { id: "sadness", name: "Sadness", color: "bg-blue-500", text: "text-blue-500" },
  { id: "anger", name: "Anger", color: "bg-red-500", text: "text-red-500" },
  { id: "fear", name: "Fear", color: "bg-purple-500", text: "text-purple-500" },
  { id: "shame", name: "Shame", color: "bg-pink-500", text: "text-pink-500" },
  { id: "disgust", name: "Disgust", color: "bg-emerald-500", text: "text-emerald-500" },
  { id: "guilt", name: "Guilt", color: "bg-orange-500", text: "text-orange-500" },
];

export default function MetricsPanel({ status, result }) {
  const [mode, setMode] = useState("prediction");
  const [hoveredRow, setHoveredRow] = useState(null);

  const scores = result?.all_scores || {};
  const currentData = RADAR_DATA[mode];

  return (
    <section className="md:col-span-6 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary">analytics</span>
          <h2 className="text-xl font-bold">Distribution</h2>
        </div>
        <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-full text-[10px] font-bold uppercase tracking-wider text-slate-500">
          <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
          Live Analysis
        </div>
      </div>

      {/* Distribution Tabs */}
      <div className="flex gap-1 mb-6 p-1 bg-slate-50 dark:bg-background-dark/50 rounded-xl border border-slate-100 dark:border-border-dark">
        {["prediction", "user", "global"].map((m) => (
          <button
            key={m}
            className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-wider rounded-lg transition-all ${
              mode === m ? "bg-primary text-white shadow-sm" : "text-slate-500 hover:text-slate-300"
            }`}
            onClick={() => setMode(m)}
          >
            {m === "prediction" ? "Current" : m}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 items-center relative">
        {/* Linear Distribution Bars */}
        <div className="space-y-4">
          {EMOTIONS.map((emo) => {
            const score = scores[emo.id] || 0;
            const pct = (score * 100).toFixed(1);
            const isHovered = hoveredRow === emo.id;

            return (
              <div 
                key={emo.id} 
                className={`distribution-row space-y-1.5 p-1 rounded-lg transition-all ${isHovered ? 'bg-primary/10 translate-x-1' : ''}`}
                onMouseEnter={() => setHoveredRow(emo.id)}
                onMouseLeave={() => setHoveredRow(null)}
              >
                <div className="flex justify-between text-xs font-bold px-1">
                  <span className="flex items-center gap-2 dark:text-slate-300">
                    {emo.name} <span className={`w-1.5 h-1.5 rounded-full ${emo.color}`}></span>
                  </span>
                  <span className={emo.id === 'joy' ? 'text-yellow-400' : 'dark:text-slate-400'}>{pct}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${emo.color} rounded-full transition-all duration-500`}
                    style={{ width: `${pct}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Radar Chart Visualization */}
        <div className="relative flex justify-center items-center py-2">
          <svg className="w-44 h-44" viewBox="0 0 100 100">
            <circle className="stroke-slate-200 dark:stroke-border-dark fill-none" cx="50" cy="50" r="45" strokeDasharray="1 3" strokeWidth="0.5"></circle>
            <circle className="stroke-slate-200 dark:stroke-border-dark fill-none" cx="50" cy="50" r="30" strokeDasharray="1 3" strokeWidth="0.5"></circle>
            <circle className="stroke-slate-200 dark:stroke-border-dark fill-none" cx="50" cy="50" r="15" strokeDasharray="1 3" strokeWidth="0.5"></circle>
            <g className="stroke-slate-200 dark:stroke-border-dark" strokeWidth="0.5">
              <line x1="50" x2="50" y1="5" y2="95"></line>
              <line x1="5" x2="95" y1="50" y2="50"></line>
              <line x1="18" x2="82" y1="18" y2="82"></line>
              <line x1="18" x2="82" y1="82" y2="18"></line>
            </g>
            <polygon 
              className="fill-primary/20 stroke-primary transition-all duration-500 ease-in-out" 
              points={currentData.points} 
              strokeLinejoin="round" 
              strokeWidth="2"
            ></polygon>
            
            {/* Interactive Labels */}
            <text className="fill-slate-400 font-bold text-[5px] cursor-pointer hover:fill-primary transition-colors" textAnchor="middle" x="50" y="4">JOY</text>
            <text className="fill-slate-400 font-bold text-[5px] cursor-pointer hover:fill-primary transition-colors" textAnchor="middle" x="92" y="52">SAD</text>
            <text className="fill-slate-400 font-bold text-[5px] cursor-pointer hover:fill-primary transition-colors" textAnchor="middle" x="50" y="98">ANG</text>
            <text className="fill-slate-400 font-bold text-[5px] cursor-pointer hover:fill-primary transition-colors" textAnchor="middle" x="8" y="52">FEA</text>
          </svg>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-[10px] font-black text-primary/40 uppercase tracking-widest">{currentData.label}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
