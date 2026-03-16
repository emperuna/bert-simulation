# Data Directory

This directory contains the dataset cache and the fine-tuned model weights. These files are typically generated at runtime or downloaded from external training sources like Google Colab.

## Directory Structure

```text
data/
├── bert_english_cache.csv    # Cached dataset (automatically fetched)
└── saved_model/              # Fine-tuned BERT weights and tokenizer
    ├── config.json           # Model configuration
    ├── model.safetensors      # Fine-tuned model weights
    ├── tokenizer_config.json # Tokenizer configuration
    ├── vocab.txt             # BERT vocabulary
    └── ...
```

## Files Description

### `bert_english_cache.csv`
- **Source:** [mariogiordano/bert_english](https://huggingface.co/datasets/mariogiordano/bert_english) via HuggingFace Rows API.
- **Content:** 5,260 rows of text data with their corresponding emotion labels (0-6).
- **Format:** CSV with columns `text`, `label`, and `text_clean`.
- **Generation:** Automatically created by `server/dataset.py` if it doesn't exist.

### `saved_model/`
- **Content:** The complete HuggingFace-compatible model directory.
- **Format:** `safetensors` for weights, JSON for configurations.
- **Usage:** The FastAPI server looks for this directory on startup. If found, it auto-loads the weights for immediate inference.
- **Deployment:** If training locally, this is populated by the `/train` endpoint. If training on Colab, download `saved_model.zip` and extract it here.

## Important Note
This entire directory is **git-ignored** (except for this README) to avoid committing large binary model files and dataset caches to version control.
