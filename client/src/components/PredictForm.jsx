// src/components/PredictForm.jsx
// Predict Emotion Card.

import { useState } from "react";
import { predict } from "../api/client";

const EXAMPLES = [
  "I finally passed my exam!",
  "It's been a long day.",
];

export default function PredictForm({ onResult, disabled }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const result = await predict(text.trim());
      onResult(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="md:col-span-6 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm">
      <div className="flex items-center gap-2 mb-6">
        <span className="material-symbols-outlined text-primary">psychology</span>
        <h2 className="text-xl font-bold">Predict Emotion</h2>
      </div>

      <form onSubmit={handleSubmit}>
        <textarea
          className="w-full h-40 p-5 rounded-2xl bg-slate-50 dark:bg-background-dark border border-slate-200 dark:border-border-dark focus:ring-2 focus:ring-primary/50 focus:border-primary outline-none resize-none transition-all placeholder:text-slate-500 text-lg dark:text-white"
          placeholder="Type some text to analyze its emotional content..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={disabled || loading}
        />

        <div className="mt-6 flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((ex) => (
              <button
                key={ex}
                type="button"
                className="px-4 py-2 text-xs font-semibold rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-transparent dark:border-border-dark text-slate-500 dark:text-slate-400"
                onClick={() => setText(ex)}
                disabled={disabled || loading}
              >
                "{ex}"
              </button>
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-3.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-lg shadow-lg shadow-primary/20 disabled:opacity-50"
            disabled={disabled || loading || !text.trim()}
          >
            {loading ? "Analyzing..." : "Analyze Content"}
            <span className="material-symbols-outlined">send</span>
          </button>
        </div>
      </form>

      {error && <p className="text-red-400 text-xs mt-4">{error}</p>}
    </section>
  );
}
