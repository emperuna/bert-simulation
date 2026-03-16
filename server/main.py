# =============================================================================
# server/main.py
# FastAPI application — exposes three endpoints:
#
#   GET  /status    — Is the model loaded? Is training running?
#   POST /train     — Fine-tune BERT (runs synchronously, returns when done)
#   POST /predict   — Classify a single sentence
# =============================================================================

from __future__ import annotations

import sys
from pathlib import Path

# Make sure sibling modules (dataset, model, schemas) are importable when the
# server is launched from any working directory.
sys.path.insert(0, str(Path(__file__).resolve().parent))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from model import BertClassifier
from schemas import (
    PredictRequest,
    PredictResponse,
    TrainRequest,
    TrainResponse,
    EpochResult,
    StatusResponse,
    EvaluateResponse,
)
from dataset import LABEL_NAMES, NUM_LABELS

# ---------------------------------------------------------------------------
# App + CORS (allows the React dev server on :5173 to call the API on :8000)
# ---------------------------------------------------------------------------
app = FastAPI(
    title="BERT Emotion Classifier",
    description="Fine-tune bert-base-uncased and predict emotions from text.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Single shared classifier instance (loaded once per process)
classifier = BertClassifier()

# Auto-load weights from data/saved_model/ if they exist (e.g. downloaded from Colab)
if classifier.load_pretrained():
    print("Loaded pre-trained weights from data/saved_model/")


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.get("/status", response_model=StatusResponse, tags=["info"])
def get_status() -> StatusResponse:
    """
    Returns the current state of the classifier:
    - whether a model is loaded / trained
    - whether a training job is in progress
    - which device (cpu / cuda) is being used
    - the label map
    """
    return StatusResponse(
        model_loaded=classifier.is_trained,
        is_training=classifier.is_training,
        device=str(classifier.device),
        num_labels=NUM_LABELS,
        label_map={str(k): v for k, v in LABEL_NAMES.items()},
    )


@app.post("/train", response_model=TrainResponse, tags=["training"])
def train(body: TrainRequest = TrainRequest()) -> TrainResponse:
    """
    Fetch the dataset from HuggingFace, fine-tune BERT, and return the
    training history + final validation accuracy.

    This call is **synchronous** — the HTTP response is sent only after all
    epochs have finished.  For a production setup you would offload this to a
    background task / queue, but synchronous is simpler to follow for learning.
    """
    if classifier.is_training:
        raise HTTPException(status_code=409, detail="Training is already in progress.")

    result = classifier.train_model(
        epochs=body.epochs,
        learning_rate=body.learning_rate,
        batch_size=body.batch_size,
        dataset_size=body.dataset_size,
    )

    return TrainResponse(
        status=result["status"],
        epochs_run=result["epochs_run"],
        final_val_accuracy=result["final_val_accuracy"],
        history=[EpochResult(**h) for h in result["history"]],
        tfidf_val_accuracy=result["tfidf_val_accuracy"],
        model_saved_path=result.get("model_saved_path"),
    )


@app.post("/predict", response_model=PredictResponse, tags=["inference"])
def predict(body: PredictRequest) -> PredictResponse:
    """
    Classify a single sentence and return:
    - predicted emotion label
    - confidence (max softmax probability)
    - scores for all 7 emotion classes
    """
    if not classifier.is_trained:
        raise HTTPException(
            status_code=400,
            detail="Model has not been trained yet. Call POST /train first.",
        )

    results = classifier.predict([body.text])
    r = results[0]

    return PredictResponse(
        text=r["text"],
        predicted_label=r["predicted_label"],
        label_id=r["label_id"],
        confidence=r["confidence"],
        all_scores=r["all_scores"],
    )


@app.get("/evaluate", response_model=EvaluateResponse, tags=["inference"])
def evaluate() -> EvaluateResponse:
    """
    Get the evaluation report of the trained model.
    Includes accuracy, confusion matrix, and classification report.
    """
    if not classifier.is_trained:
        raise HTTPException(
            status_code=400,
            detail="Model has not been trained yet. Call POST /train first.",
        )
    return EvaluateResponse(**classifier.get_evaluation_report())


# ---------------------------------------------------------------------------
# Dev entry point:  python main.py
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        reload=True,
        reload_dirs=[str(Path(__file__).resolve().parent)],
    )
