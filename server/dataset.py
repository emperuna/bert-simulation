# =============================================================================
# server/dataset.py
# Responsible for:
#   - Fetching rows from the HuggingFace dataset API
#   - Text cleaning / preprocessing
#   - Caching the raw CSV to data/ so repeated runs skip the network call
# =============================================================================

import re
import json
import ssl
import urllib.request
from pathlib import Path

import certifi

import pandas as pd
from sklearn.model_selection import train_test_split

# ---------------------------------------------------------------------------
# Label map — 7 emotion classes in mariogiordano/bert_english
# ---------------------------------------------------------------------------
LABEL_NAMES: dict[int, str] = {
    0: "joy",
    1: "sadness",
    2: "anger",
    3: "fear",
    4: "shame",
    5: "disgust",
    6: "guilt",
}
NUM_LABELS: int = len(LABEL_NAMES)

# Path to the project-level data/ directory (two levels up from server/)
DATA_DIR = Path(__file__).resolve().parent.parent / "data"
CACHE_FILE = DATA_DIR / "bert_english_cache.csv"

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def clean_text(text: str) -> str:
    """
    Light normalisation applied before tokenisation:
    - Collapse newlines / tabs to a single space
    - Remove the enclosing square-bracket 'no-emotion' markers
    - Collapse multiple spaces
    - Lowercase
    """
    text = text.strip()
    text = re.sub(r"[\r\n\t]+", " ", text)
    text = re.sub(r"^\[|\]$", "", text).strip()
    text = re.sub(r"\s{2,}", " ", text)
    text = text.lower()
    return text


def fetch_dataset(length: int = 5260, use_cache: bool = True) -> pd.DataFrame:
    """
    Fetch `length` rows from the HuggingFace dataset API, paginating
    automatically (the API is capped at 100 rows per request).

    If a cached CSV already exists in data/ and use_cache=True the network
    call is skipped and the CSV is loaded instead.  A fresh fetch always
    overwrites the cache.

    Returns a DataFrame with columns:
        text       — original sentence
        text_clean — cleaned / normalised sentence
        label      — integer emotion label (0-6)
    """
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    if use_cache and CACHE_FILE.exists():
        df = pd.read_csv(CACHE_FILE)
        return df

    PAGE_SIZE = 100  # HuggingFace API hard limit per request
    ctx = ssl.create_default_context(cafile=certifi.where())
    rows = []
    offset = 0

    while offset < length:
        batch = min(PAGE_SIZE, length - offset)
        url = (
            "https://datasets-server.huggingface.co/rows"
            f"?dataset=mariogiordano%2Fbert_english"
            f"&config=default&split=train&offset={offset}&length={batch}"
        )
        with urllib.request.urlopen(url, context=ctx) as response:
            data = json.loads(response.read().decode())

        page_rows = data.get("rows", [])
        if not page_rows:
            break  # no more data

        rows.extend(
            {"text": r["row"]["text"], "label": r["row"]["label"]}
            for r in page_rows
        )
        offset += len(page_rows)

        # Stop early if the API returned fewer rows than requested (end of split)
        if len(page_rows) < batch:
            break

    df = pd.DataFrame(rows)
    df["text_clean"] = df["text"].apply(clean_text)

    # Cache to disk
    df.to_csv(CACHE_FILE, index=False)

    return df


def get_splits(
    df: pd.DataFrame,
    test_size: float = 0.20,
    seed: int = 42,
) -> tuple:
    """
    Stratified 80/20 train-validation split.

    Returns (X_train, X_val, y_train, y_val) where X_* are lists of
    cleaned text strings and y_* are lists of integer labels.
    """
    X = df["text_clean"].tolist()
    y = df["label"].tolist()
    return train_test_split(X, y, test_size=test_size, random_state=seed, stratify=y)
