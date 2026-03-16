<div align="center">

# BERT Emotion Classifier

![Python](https://img.shields.io/badge/Python-3.12-3776AB?style=flat-square&logo=python&logoColor=white)
![PyTorch](https://img.shields.io/badge/PyTorch-2.2.2-EE4C2C?style=flat-square&logo=pytorch&logoColor=white)
![HuggingFace](https://img.shields.io/badge/Transformers-4.x-FFD21E?style=flat-square&logo=huggingface&logoColor=black)
![FastAPI](https://img.shields.io/badge/FastAPI-0.110+-009688?style=flat-square&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Google Colab](https://img.shields.io/badge/Google_Colab-Training-F9AB00?style=flat-square&logo=googlecolab&logoColor=white)

A full-stack web application that fine-tunes `bert-base-uncased` on a 7-class emotion dataset and exposes live predictions through a React UI. Training runs on Google Colab (GPU), and the saved weights are served locally by a FastAPI backend.

</div>

---

## Emotion Classes

| ID | Label   | ID | Label   |
|----|---------|-----|---------|
| 0  | Joy     | 4  | Shame   |
| 1  | Sadness | 5  | Disgust |
| 2  | Anger   | 6  | Guilt   |
| 3  | Fear    |    |         |

Dataset: [`mariogiordano/bert_english`](https://huggingface.co/datasets/mariogiordano/bert_english) — 5,260 training samples.

---

## Architecture

```
bert-simulation/
├── server/                  # FastAPI backend (Python 3.12)
│   ├── main.py              # 4 REST endpoints
│   ├── model.py             # BertClassifier — training, inference, evaluation
│   ├── dataset.py           # HuggingFace fetch, cleaning, caching, splits
│   ├── schemas.py           # Pydantic request/response models
│   └── requirements.txt     # Pinned deps for Intel Mac + Python 3.12
├── client/                  # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx          # Root layout (bento grid, status polling)
│   │   ├── index.css        # Dark theme + emotion colour variables
│   │   ├── api/client.js    # fetch wrappers for all 4 endpoints
│   │   └── components/
│   │       ├── StatusBadge.jsx    # Model ready / training / idle indicator
│   │       ├── TrainPanel.jsx     # Hyperparameter form + epoch history table
│   │       ├── PredictForm.jsx    # Text input + example pills
│   │       ├── ResultCard.jsx     # Top label + confidence score
│   │       ├── MetricsPanel.jsx   # Radar chart + distribution bars
│   │       └── EmotionStickers.jsx # SVG emotion icons
│   └── vite.config.js       # Proxy /api/* → localhost:8000
├── colab_training.ipynb     # GPU training notebook (Google Colab T4)
└── data/                    # Auto-populated at runtime (git-ignored)
    ├── bert_english_cache.csv   # Cached dataset (fetched once)
    └── saved_model/             # Fine-tuned BERT weights
```

---

## API Endpoints

| Method | Path       | Description |
|--------|-----------|-------------|
| `GET`  | `/status`  | Model loaded?, training in progress?, device, label map |
| `POST` | `/train`   | Fine-tune BERT — accepts `epochs`, `learning_rate`, `batch_size`, `dataset_size` |
| `POST` | `/predict` | Classify a sentence — returns label, confidence, all 7 class scores |
| `GET`  | `/evaluate`| Validation accuracy, confusion matrix, full classification report |

---

## Quickstart

### Prerequisites

- Python 3.12 (`/usr/local/bin/python3.12`)
- Node.js 18+
- A trained `saved_model/` (see [Training on Colab](#training-on-colab) below)

### 1. Backend

```bash
cd server
python3.12 -m venv venv
source venv/bin/activate
pip install "numpy<2.0.0"       # install numpy first (torch 2.2.x requirement)
pip install -r requirements.txt
python main.py                  # starts on http://localhost:8000
```

If `data/saved_model/` exists the server prints:
```
Loaded pre-trained weights from data/saved_model/
```
and the model is immediately ready to serve predictions.

### 2. Frontend

```bash
cd client
npm install
npm run dev                     # starts on http://localhost:5173
```

Open [http://localhost:5173](http://localhost:5173).

---

## Training on Colab

Local CPU training is impractically slow. Use the included Colab notebook to train on a free T4 GPU (~15–20 minutes for 5 epochs over 5,260 samples).

1. Open [Google Colab](https://colab.research.google.com) → **File → Upload notebook** → select `colab_training.ipynb`
2. Set runtime: **Runtime → Change runtime type → T4 GPU**
3. Run all cells in order — the notebook will:
   - Fetch all 5,260 training rows from HuggingFace (paginated)
   - Fit a TF-IDF baseline for comparison
   - Fine-tune `bert-base-uncased` for 5 epochs with AdamW + linear warmup
   - Print a full classification report and confusion matrix
   - Save weights → zip → upload to Google Drive + trigger browser download
4. Download `saved_model.zip`, verify it, and extract:

```bash
unzip -t ~/Downloads/saved_model.zip        # should show "No errors detected"
unzip ~/Downloads/saved_model.zip -d data/
```

5. Restart the local server — it auto-loads the weights on startup.

> **Expected accuracy:** ~70–80% validation accuracy with 5 epochs on the full dataset.

---

## Environment Notes

This project was developed on an **Intel Mac (x86_64)** with the following version constraints:

| Package | Version | Reason |
|---------|---------|--------|
| `torch` | `2.2.2` | Last version with Intel Mac CPU wheels |
| `numpy` | `<2.0.0` | `torch 2.2.x` was compiled against NumPy 1.x |
| `transformers` | `>=4.38,<5` | `transformers 5.x` requires `torch >= 2.4` |
| `vite` | `6.x` | Vite 7+ uses Rolldown (Rust bundler) which causes a bus error on Intel Mac |

On Apple Silicon or Linux these constraints do not apply — you can use current versions.

---

## How It Works

### Fine-tuning

1. `dataset.py` fetches 5,260 sentences from the HuggingFace rows API (paginated, 100/request), cleans and caches them to `data/bert_english_cache.csv`
2. An 80/20 stratified split produces ~4,208 train / ~1,052 val samples
3. A TF-IDF + LogisticRegression baseline is fitted first for comparison
4. `bert-base-uncased` is loaded with a 7-class classification head and fine-tuned for 5 epochs using:
   - **AdamW** (`lr=2e-5`, `weight_decay=0.01`)
   - **Linear warmup** scheduler (10% of total steps)
   - **Gradient clipping** at 1.0
5. Weights are saved to `data/saved_model/` in HuggingFace `safetensors` format

### Inference

`/predict` accepts raw text, applies the same `clean_text` normalization used during training, tokenizes to `max_length=128`, and returns a softmax probability distribution over all 7 classes.
