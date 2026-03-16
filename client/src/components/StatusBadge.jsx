// src/components/StatusBadge.jsx
// Displays the model's current state with a pulsing dot indicator.

export default function StatusBadge({ status }) {
  if (!status) {
    return (
      <div className="flex items-center">
        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">
          <span className="w-2 h-2 rounded-full bg-slate-500 mr-2"></span>
          Connecting...
        </span>
      </div>
    );
  }

  if (status.is_training) {
    return (
      <div className="flex items-center">
        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
          <span className="w-2 h-2 rounded-full bg-blue-500 mr-2 animate-pulse"></span>
          Training in progress
        </span>
      </div>
    );
  }

  if (status.model_loaded) {
    return (
      <div className="flex items-center">
        <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-2 h-2 rounded-full bg-emerald-500 mr-2 animate-pulse"></span>
          Model ready — {status.device?.toUpperCase() || "CPU"}
        </span>
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <span className="inline-flex items-center px-3 py-1.5 rounded-full text-xs font-semibold bg-slate-500/10 text-slate-400 border border-slate-500/20">
        <span className="w-2 h-2 rounded-full bg-slate-500 mr-2"></span>
        Model not trained
      </span>
    </div>
  );
}
