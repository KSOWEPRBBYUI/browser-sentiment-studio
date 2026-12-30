---
title: Browser Sentiment Studio
emoji: 💬
colorFrom: blue
colorTo: green
sdk: static
app_file: index.html
pinned: false
license: mit
short_description: Private in-browser English sentiment analysis
---

# Browser Sentiment Studio

Private, in-browser sentiment analysis for English text. Paste a review, a
support message, or a draft, and see whether it reads as **POSITIVE** or
**NEGATIVE** — without sending the text to a server.

**Source code:** [https://github.com/KSOWEPRBBYUI/browser-sentiment-studio](https://github.com/KSOWEPRBBYUI/browser-sentiment-studio)

## How it works

This Space is a static page. On your first analysis it downloads
[Transformers.js](https://huggingface.co/docs/transformers.js) and the model
[`Xenova/distilbert-base-uncased-finetuned-sst-2-english`](https://huggingface.co/Xenova/distilbert-base-uncased-finetuned-sst-2-english)
(DistilBERT fine-tuned on SST-2, Apache-2.0), then runs inference entirely in
your browser. Your text is not uploaded by this app.

## Features

- Single-text analysis with a confidence score.
- Batch analysis (one text per line, up to 50 lines) with a summary table.
- Import a local `.txt` file for batch analysis; it is read in your browser
  only and is not uploaded.
- CSV export of batch results.
- Prefilled examples for a one-click first result.

## Limitations

- English-focused model; other languages may be unreliable.
- Binary POSITIVE/NEGATIVE labels only — no neutral class.
- Sarcasm, irony, and mixed feelings can be misread.
- Confidence is the model's own estimate, not a guarantee of correctness.
- The first model download is tens of megabytes and can take a while on slow
  connections.

This Space's own code is released under the MIT License.
