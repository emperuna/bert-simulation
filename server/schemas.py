# =============================================================================
# server/schemas.py
# Pydantic models for FastAPI request / response validation
# =============================================================================

from __future__ import annotations

from typing import Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Prediction
# ---------------------------------------------------------------------------

class PredictRequest(BaseModel):
    """Body sent by the client to POST /predict."""
    text: str = Field(..., min_length=1, description="Raw sentence to classify")


class PredictResponse(BaseModel):
    """Response returned by POST /predict."""
    text: str
    predicted_label: str
    label_id: int
    confidence: float
    all_scores: dict[str, float]  # label_name -> probability for every class


# ---------------------------------------------------------------------------
# Training
# ---------------------------------------------------------------------------

class TrainRequest(BaseModel):
    """
    Optional body for POST /train.
    All fields are optional so the client can trigger training with {}.
    """
    epochs: int = Field(default=5, ge=1, le=20, description="Number of fine-tuning epochs")
    learning_rate: float = Field(default=2e-5, gt=0, description="AdamW learning rate")
    batch_size: int = Field(default=8, ge=1, description="Training batch size")
    dataset_size: int = Field(
        default=5260, ge=20, le=5260,
        description="Number of rows to fetch from HuggingFace API (max 5260)"
    )


class EpochResult(BaseModel):
    epoch: int
    train_loss: float
    val_accuracy: float


class TrainResponse(BaseModel):
    """Response returned by POST /train once the job finishes."""
    status: str                        # "ok" | "error"
    epochs_run: int
    final_val_accuracy: float
    history: list[EpochResult]
    tfidf_val_accuracy: float          # baseline for comparison
    model_saved_path: Optional[str]    # path inside data/ if saved to disk


# ---------------------------------------------------------------------------
# Status
# ---------------------------------------------------------------------------

class StatusResponse(BaseModel):
    """Response returned by GET /status."""
    model_loaded: bool
    is_training: bool
    device: str
    num_labels: int
    label_map: dict[str, str]          # "0" -> "joy", etc.


class EvaluateResponse(BaseModel):
    """Response returned by GET /evaluate."""
    accuracy: float
    confusion_matrix: list[list[int]]
    label_names: list[str]
    classification_report: dict
