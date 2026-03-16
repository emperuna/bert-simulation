// src/api/client.js
// Thin wrapper around the FastAPI backend.
// All fetch calls live here so components stay clean.

const BASE_URL = "http://localhost:8000";

/**
 * GET /status
 * Returns { model_loaded, is_training, device, num_labels, label_map }
 */
export async function getStatus() {
  const res = await fetch(`${BASE_URL}/status`);
  if (!res.ok) throw new Error(`Status fetch failed: ${res.status}`);
  return res.json();
}

/**
 * POST /train
 * @param {object} params - { epochs, learning_rate, batch_size, dataset_size }
 * Returns the full TrainResponse JSON
 */
export async function trainModel(params = {}) {
  const res = await fetch(`${BASE_URL}/train`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Training failed");
  }
  return res.json();
}

/**
 * POST /predict
 * @param {string} text - Raw sentence to classify
 * Returns { text, predicted_label, label_id, confidence, all_scores }
 */
export async function predict(text) {
  const res = await fetch(`${BASE_URL}/predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Prediction failed");
  }
  return res.json();
}

/**
 * GET /evaluate
 * Returns { accuracy, confusion_matrix, label_names, classification_report }
 */
export async function getEvaluation() {
  const res = await fetch(`${BASE_URL}/evaluate`);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail ?? "Evaluation failed");
  }
  return res.json();
}
