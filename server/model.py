# =============================================================================
# server/model.py
# Encapsulates all ML logic:
#   - TF-IDF baseline
#   - BERT tokenisation
#   - Fine-tuning loop
#   - Inference / prediction
#   - Evaluation helpers
# =============================================================================

from __future__ import annotations

import os
from pathlib import Path
from typing import Optional

import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader
from torch.optim import AdamW
from transformers import (
    BertTokenizer,
    BertForSequenceClassification,
    get_linear_schedule_with_warmup,
)
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, classification_report

from dataset import LABEL_NAMES, NUM_LABELS, get_splits, fetch_dataset, clean_text

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------
MAX_LEN = 128
MODEL_NAME = "bert-base-uncased"
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
SAVED_MODEL_DIR = DATA_DIR / "saved_model"


# ---------------------------------------------------------------------------
# PyTorch Dataset wrapper
# ---------------------------------------------------------------------------

class EmotionDataset(Dataset):
    """Wraps HuggingFace tokenizer output + integer labels as a Dataset."""

    def __init__(self, encodings: dict, labels: list[int]):
        self.encodings = encodings
        self.labels = labels

    def __len__(self) -> int:
        return len(self.labels)

    def __getitem__(self, idx: int) -> dict:
        item = {key: val[idx] for key, val in self.encodings.items()}
        item["labels"] = torch.tensor(self.labels[idx], dtype=torch.long)
        return item


# ---------------------------------------------------------------------------
# BertClassifier — main class used by the FastAPI app
# ---------------------------------------------------------------------------

class BertClassifier:
    """
    Thin wrapper around BertForSequenceClassification that exposes:
        train_model()   — fine-tune on the HuggingFace dataset
        predict()       — run inference on one or more sentences
        evaluate()      — compute accuracy / confusion-matrix / report
    """

    def __init__(self):
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.tokenizer: Optional[BertTokenizer] = None
        self.model: Optional[BertForSequenceClassification] = None
        self.is_trained: bool = False
        self.is_training: bool = False

        # TF-IDF baseline — fitted during train_model()
        self.tfidf: Optional[TfidfVectorizer] = None
        self.tfidf_clf: Optional[LogisticRegression] = None
        self.tfidf_val_accuracy: float = 0.0

    # ------------------------------------------------------------------
    # Internal helpers
    # ------------------------------------------------------------------

    def _load_tokenizer(self) -> None:
        if self.tokenizer is None:
            self.tokenizer = BertTokenizer.from_pretrained(MODEL_NAME)

    def _tokenize(self, texts: list[str]) -> dict:
        """Tokenize a list of already-cleaned texts."""
        self._load_tokenizer()
        return self.tokenizer(
            texts,
            padding="max_length",
            truncation=True,
            max_length=MAX_LEN,
            return_tensors="pt",
        )

    def _make_loaders(
        self,
        X_train: list[str],
        y_train: list[int],
        X_val: list[str],
        y_val: list[int],
        batch_size: int,
    ) -> tuple[DataLoader, DataLoader]:
        train_enc = self._tokenize(X_train)
        val_enc   = self._tokenize(X_val)
        train_ds  = EmotionDataset(train_enc, y_train)
        val_ds    = EmotionDataset(val_enc,   y_val)
        return (
            DataLoader(train_ds, batch_size=batch_size, shuffle=True),
            DataLoader(val_ds,   batch_size=batch_size, shuffle=False),
        )

    def _eval_loop(
        self, loader: DataLoader
    ) -> tuple[float, list[int], list[int]]:
        """Run model in eval mode over `loader`. Returns (accuracy, y_true, y_pred)."""
        self.model.eval()
        all_preds, all_labels = [], []
        with torch.no_grad():
            for batch in loader:
                ids   = batch["input_ids"].to(self.device)
                mask  = batch["attention_mask"].to(self.device)
                lbls  = batch["labels"].to(self.device)
                logits = self.model(input_ids=ids, attention_mask=mask).logits
                preds  = torch.argmax(logits, dim=1)
                all_preds.extend(preds.cpu().numpy())
                all_labels.extend(lbls.cpu().numpy())
        acc = accuracy_score(all_labels, all_preds)
        return acc, all_labels, all_preds

    # ------------------------------------------------------------------
    # TF-IDF baseline (run inside train_model so results are always fresh)
    # ------------------------------------------------------------------

    def _fit_tfidf(
        self,
        X_train: list[str],
        y_train: list[int],
        X_val: list[str],
        y_val: list[int],
    ) -> float:
        self.tfidf = TfidfVectorizer(
            max_features=5000, ngram_range=(1, 2), sublinear_tf=True
        )
        X_tr = self.tfidf.fit_transform(X_train)
        X_v  = self.tfidf.transform(X_val)
        self.tfidf_clf = LogisticRegression(max_iter=1000, random_state=42)
        self.tfidf_clf.fit(X_tr, y_train)
        preds = self.tfidf_clf.predict(X_v)
        acc = accuracy_score(y_val, preds)
        self.tfidf_val_accuracy = acc
        return acc

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def load_pretrained(self, path: str | None = None) -> bool:
        """
        Load model weights that were saved by Colab (or a previous training run).

        Looks in `data/saved_model/` by default.  Returns True on success,
        False if the directory doesn't exist or the weights file is corrupt.
        """
        load_dir = Path(path) if path else SAVED_MODEL_DIR
        if not load_dir.exists():
            return False
        try:
            self.model = BertForSequenceClassification.from_pretrained(
                str(load_dir), num_labels=NUM_LABELS
            )
            self.model.to(self.device)
            self.tokenizer = BertTokenizer.from_pretrained(str(load_dir))
            self.is_trained = True
            return True
        except Exception as e:
            print(f"WARNING: Could not load weights from {load_dir}: {e}")
            self.model = None
            self.tokenizer = None
            self.is_trained = False
            return False

    def train_model(
        self,
        epochs: int = 5,
        learning_rate: float = 2e-5,
        batch_size: int = 8,
        dataset_size: int = 5260,
    ) -> dict:
        """
        1. Fetch + split dataset
        2. Fit TF-IDF baseline
        3. Fine-tune BERT for `epochs` epochs
        4. Save model weights to data/saved_model/
        5. Return training history + final metrics
        """
        self.is_training = True
        try:
            # ---- Data ----
            df = fetch_dataset(length=dataset_size)
            X_train, X_val, y_train, y_val = get_splits(df)

            # ---- TF-IDF baseline ----
            tfidf_acc = self._fit_tfidf(X_train, y_train, X_val, y_val)

            # ---- BERT setup ----
            self._load_tokenizer()
            self.model = BertForSequenceClassification.from_pretrained(
                MODEL_NAME, num_labels=NUM_LABELS
            )
            self.model.to(self.device)

            train_loader, val_loader = self._make_loaders(
                X_train, y_train, X_val, y_val, batch_size
            )

            optimizer = AdamW(
                self.model.parameters(), lr=learning_rate, weight_decay=0.01
            )
            total_steps  = len(train_loader) * epochs
            warmup_steps = int(0.1 * total_steps)
            scheduler = get_linear_schedule_with_warmup(
                optimizer,
                num_warmup_steps=warmup_steps,
                num_training_steps=total_steps,
            )

            # ---- Training loop ----
            history = []
            for epoch in range(1, epochs + 1):
                self.model.train()
                total_loss = 0.0

                for batch in train_loader:
                    ids   = batch["input_ids"].to(self.device)
                    mask  = batch["attention_mask"].to(self.device)
                    lbls  = batch["labels"].to(self.device)

                    outputs = self.model(
                        input_ids=ids, attention_mask=mask, labels=lbls
                    )
                    loss = outputs.loss

                    optimizer.zero_grad()
                    loss.backward()
                    torch.nn.utils.clip_grad_norm_(self.model.parameters(), 1.0)
                    optimizer.step()
                    scheduler.step()

                    total_loss += loss.item()

                avg_loss = total_loss / len(train_loader)
                val_acc, _, _ = self._eval_loop(val_loader)
                history.append(
                    {"epoch": epoch, "train_loss": avg_loss, "val_accuracy": val_acc}
                )

            # ---- Save model ----
            SAVED_MODEL_DIR.mkdir(parents=True, exist_ok=True)
            self.model.save_pretrained(str(SAVED_MODEL_DIR))
            self.tokenizer.save_pretrained(str(SAVED_MODEL_DIR))
            self.is_trained = True

            return {
                "status": "ok",
                "epochs_run": epochs,
                "final_val_accuracy": history[-1]["val_accuracy"],
                "history": history,
                "tfidf_val_accuracy": tfidf_acc,
                "model_saved_path": str(SAVED_MODEL_DIR),
            }
        finally:
            self.is_training = False

    def predict(self, texts: list[str]) -> list[dict]:
        """
        Run inference on a list of raw sentences.

        Each result dict contains:
            text            — original input
            predicted_label — emotion name string
            label_id        — integer label
            confidence      — max softmax probability
            all_scores      — {label_name: probability} for all 7 classes
        """
        if self.model is None:
            raise RuntimeError("Model not trained yet. Call /train first.")

        self.model.eval()
        cleaned   = [clean_text(t) for t in texts]
        encodings = self._tokenize(cleaned)
        ids  = encodings["input_ids"].to(self.device)
        mask = encodings["attention_mask"].to(self.device)

        with torch.no_grad():
            logits = self.model(input_ids=ids, attention_mask=mask).logits
            probs  = torch.softmax(logits, dim=1).cpu().numpy()

        results = []
        for text, prob_row in zip(texts, probs):
            label_id = int(np.argmax(prob_row))
            results.append(
                {
                    "text":            text,
                    "predicted_label": LABEL_NAMES[label_id],
                    "label_id":        label_id,
                    "confidence":      round(float(prob_row[label_id]), 4),
                    "all_scores": {
                        LABEL_NAMES[i]: round(float(prob_row[i]), 4)
                        for i in range(NUM_LABELS)
                    },
                }
            )
        return results

    def get_evaluation_report(self) -> dict:
        """
        Re-run validation and return accuracy, confusion matrix, and a full
        classification report (requires model to be trained).
        """
        if self.model is None:
            raise RuntimeError("Model not trained yet. Call /train first.")

        df = fetch_dataset()
        _, X_val, _, y_val = get_splits(df)
        val_enc = self._tokenize(X_val)
        val_ds  = EmotionDataset(val_enc, y_val)
        val_loader = DataLoader(val_ds, batch_size=8, shuffle=False)

        acc, y_true, y_pred = self._eval_loop(val_loader)
        cm = confusion_matrix(y_true, y_pred).tolist()
        label_names = [LABEL_NAMES[i] for i in range(NUM_LABELS)]
        report = classification_report(
            y_true, y_pred, target_names=label_names,
            zero_division=0, output_dict=True
        )
        return {
            "accuracy": acc,
            "confusion_matrix": cm,
            "label_names": label_names,
            "classification_report": report,
        }
