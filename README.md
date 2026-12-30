# Browser Sentiment Studio

Private, in-browser sentiment analysis for English text. Paste a review, a
support message, or a draft, and see whether it reads as **POSITIVE** or
**NEGATIVE** — without sending the text to a server.

**Live demo:** [https://huggingface.co/spaces/KSOWEPRBBYUI/browser-sentiment-studio](https://huggingface.co/spaces/KSOWEPRBBYUI/browser-sentiment-studio)

## The problem it solves

Checking the tone of customer feedback usually means either reading everything
by hand or uploading it to a third-party API. That is slow, and it raises
privacy questions when the text contains customer details. Browser Sentiment
Studio runs a real open sentiment model directly in the browser instead:

- **Private by design** — after the one-time model download, analysis happens
  on your device. This app does not upload your text anywhere.
- **Free and account-free** — no API key, no sign-up, no usage limits.
- **Fast to try** — prefilled examples give a first result in under a minute.

## Features (v0.2)

- Single-text sentiment analysis with a confidence score and visual bar.
- Batch analysis: one text per line, up to 50 lines, with a results table and
  a positive/negative summary.
- Import a local `.txt` file for batch analysis (one text per line); the file
  is read in your browser only and is not uploaded.
- CSV export of batch results (`text,label,confidence`).
- Prefilled example texts you can run with one click.
- Clear loading status and a retry-friendly error message if the model
  download fails.
- Works as a static site — no build step and no backend.

## How to run locally

You need a static file server, because the page uses JavaScript modules
(opening `index.html` directly from disk may be blocked by the browser).

```bash
# From this folder:
python3 -m http.server 8000
# Then open http://localhost:8000 in your browser.
```

An internet connection is needed on first use to download the Transformers.js
library and the model files. Later visits can reuse the browser cache.

## Example input and output

Single text:

```text
Input:  The checkout was quick and the support team solved my problem in minutes.
Output: POSITIVE with a confidence score shown as a percentage (for example, 92.3%).
```

The exact confidence depends on the model run. The formatting helpers behind
the display are covered by automated tests; for example,
`formatConfidence(0.9234)` returns `"92.3%"`.

Batch input (one text per line; blank lines are ignored) can be exported as
CSV. The CSV generator produces exactly this shape:

```csv
text,label,confidence
"I loved it, truly",POSITIVE,0.9900
It broke,NEGATIVE,0.8750
```

Sample texts for batch mode are in
[`examples/sample-texts.txt`](examples/sample-texts.txt).

## Model and license attribution

- Model: [`Xenova/distilbert-base-uncased-finetuned-sst-2-english`](https://huggingface.co/Xenova/distilbert-base-uncased-finetuned-sst-2-english),
  an ONNX conversion of `distilbert/distilbert-base-uncased-finetuned-sst-2-english`
  (DistilBERT fine-tuned on the SST-2 dataset), published under the
  **Apache-2.0** license.
- Runtime: [Transformers.js](https://huggingface.co/docs/transformers.js)
  (`@xenova/transformers` 2.17.2, loaded from the jsDelivr CDN), also
  Apache-2.0.
- This project's own code is released under the [MIT License](LICENSE).

## Honest limitations

- **English-focused.** The model was fine-tuned on English SST-2 data; other
  languages may produce unreliable labels.
- **Binary labels only.** Every input is classified as POSITIVE or NEGATIVE,
  including neutral or factual text. There is no neutral class.
- **Context matters.** Sarcasm, irony, mixed feelings, and domain-specific
  wording can be misread.
- **Confidence is an estimate.** It is the model's own score, not proof that
  the label is correct. Do not use it as the only basis for important
  decisions about people.
- **Length limits.** Single texts and batch lines are capped at 2,000
  characters, and batches at 50 lines, to keep the browser responsive.
- **First load is heavy.** The quantized model is tens of megabytes; on a slow
  connection the first analysis can take a while. If the download fails, the
  page explains the problem and lets you retry.

## Development

The rule-based helper logic (input parsing, validation, CSV generation,
result formatting) lives in [`src/helpers.js`](src/helpers.js) and is covered
by tests in [`tests/helpers.test.mjs`](tests/helpers.test.mjs), including
edge cases such as empty input, CRLF line endings, CSV quoting, and unknown
model labels.

```bash
node --test   # requires Node.js 18 or newer; no dependencies to install
```

## Project layout

```text
index.html                  Static page (also the Hugging Face Space entry point)
src/app.js                  Page logic and model loading
src/helpers.js              Pure, testable helper logic
tests/helpers.test.mjs      Automated tests for the helpers
examples/sample-texts.txt   Sample batch input
hf-space/                   Ready-to-upload Hugging Face Static Space copy
```
