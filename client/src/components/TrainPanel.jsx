// src/components/TrainPanel.jsx
// Lets the user kick off a fine-tuning job with configurable hyperparameters.

import { useState } from "react";
import { trainModel } from "../api/client";

const DEFAULTS = {
  epochs: 5,
  learning_rate: 2e-5,
  batch_size: 8,
  dataset_size: 5260,
};

export default function TrainPanel({ onTrainComplete, status }) {
  const [params, setParams] = useState(DEFAULTS);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;
    setParams((prev) => ({ ...prev, [name]: Number(value) }));
  }

  async function handleTrain() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await trainModel(params);
      setResult(data);
      onTrainComplete?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="md:col-span-7 bg-white dark:bg-card-dark border border-slate-200 dark:border-border-dark rounded-3xl p-6 shadow-sm flex flex-col">
      <div className="flex items-center gap-2 mb-6">
        <span className="material-symbols-outlined text-primary">model_training</span>
        <h2 className="text-xl font-bold">Train Model</h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-background-dark/50 border border-slate-100 dark:border-border-dark">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Epochs</p>
          <input
            type="number" name="epochs" min={1} max={20}
            className="bg-transparent border-none p-0 text-xl font-bold w-full focus:ring-0"
            value={params.epochs} onChange={handleChange}
          />
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-background-dark/50 border border-slate-100 dark:border-border-dark">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">LR</p>
          <input
            type="number" name="learning_rate" step="1e-6"
            className="bg-transparent border-none p-0 text-xl font-bold w-full focus:ring-0"
            value={params.learning_rate} onChange={handleChange}
          />
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-background-dark/50 border border-slate-100 dark:border-border-dark">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Batch</p>
          <input
            type="number" name="batch_size" min={1}
            className="bg-transparent border-none p-0 text-xl font-bold w-full focus:ring-0"
            value={params.batch_size} onChange={handleChange}
          />
        </div>
        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-background-dark/50 border border-slate-100 dark:border-border-dark">
          <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Size</p>
          <input
            type="number" name="dataset_size" min={20} max={5260}
            className="bg-transparent border-none p-0 text-xl font-bold w-full focus:ring-0"
            value={params.dataset_size} onChange={handleChange}
          />
        </div>
      </div>

      <button 
        className="w-full py-3.5 bg-primary hover:bg-primary/90 text-white font-bold rounded-2xl transition-all active:scale-[0.98] mb-6 disabled:opacity-50"
        onClick={handleTrain}
        disabled={loading || status?.is_training}
      >
        {loading ? "Training..." : "Start Training"}
      </button>

      {error && <p className="text-red-400 text-xs mb-4">{error}</p>}

      <div className="mt-auto">
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-border-dark">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-background-dark/80 text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Epoch</th>
                <th className="px-4 py-2 font-medium">Loss</th>
                <th className="px-4 py-2 font-medium text-right">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-border-dark">
              {result ? (
                result.history.map((h, i) => (
                  <tr key={h.epoch} className={i === result.history.length - 1 ? "bg-primary/5" : ""}>
                    <td className={`px-4 py-2 ${i === result.history.length - 1 ? "font-bold text-primary" : ""}`}>{h.epoch}</td>
                    <td className={`px-4 py-2 ${i === result.history.length - 1 ? "font-bold text-primary" : ""}`}>{h.train_loss.toFixed(3)}</td>
                    <td className={`px-4 py-2 text-right ${i === result.history.length - 1 ? "font-bold text-primary" : ""}`}>
                      {(h.val_accuracy * 100).toFixed(1)}%
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="3" className="px-4 py-4 text-center text-slate-500 italic">No training data yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
