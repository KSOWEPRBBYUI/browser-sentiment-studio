// Browser Sentiment Studio - page logic.
// The sentiment model runs entirely in the browser via Transformers.js.
// Text entered on this page is never sent to a server by this app; the only
// network traffic is downloading the library and model files on first use.

import {
  EXAMPLES,
  validateText,
  parseBatchInput,
  normalizeResult,
  formatConfidence,
  resultsToCsv,
  summarizeResults,
  normalizeImportedText,
} from "./helpers.js";

const MODEL_ID = "Xenova/distilbert-base-uncased-finetuned-sst-2-english";
const LIBRARY_URL = "https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2";

const statusEl = document.querySelector("#model-status");
const singleInput = document.querySelector("#single-input");
const singleButton = document.querySelector("#single-button");
const singleResult = document.querySelector("#single-result");
const batchInput = document.querySelector("#batch-input");
const batchButton = document.querySelector("#batch-button");
const batchSummary = document.querySelector("#batch-summary");
const batchTableBody = document.querySelector("#batch-results tbody");
const downloadButton = document.querySelector("#download-csv");
const batchFileInput = document.querySelector("#batch-file");
const exampleList = document.querySelector("#examples");

let classifierPromise = null;
let lastBatchResults = [];

function setStatus(message, state = "idle") {
  statusEl.textContent = message;
  statusEl.dataset.state = state;
}

function setBusy(busy) {
  singleButton.disabled = busy;
  batchButton.disabled = busy;
  singleButton.textContent = busy ? "Working..." : "Analyze sentiment";
  batchButton.textContent = busy ? "Working..." : "Analyze batch";
}

// Load the library and model lazily, only when the user first analyzes text.
// If loading fails, reset so the user can retry instead of being stuck.
async function getClassifier() {
  if (!classifierPromise) {
    classifierPromise = (async () => {
      setStatus("Loading the model in your browser. The first download can take a while...", "loading");
      const { pipeline, env } = await import(LIBRARY_URL);
      env.allowLocalModels = false;
      const classifier = await pipeline("sentiment-analysis", MODEL_ID, {
        progress_callback: (progress) => {
          if (progress?.status === "progress" && progress.file) {
            const percent = Math.round(progress.progress ?? 0);
            setStatus(`Downloading model file ${progress.file} (${percent}%)...`, "loading");
          }
        },
      });
      setStatus("Model ready. Analysis runs locally in your browser.", "ready");
      return classifier;
    })();
    classifierPromise.catch(() => {
      classifierPromise = null;
    });
  }
  return classifierPromise;
}

function modelErrorMessage(error) {
  console.error(error);
  return "The model could not be loaded. Check your internet connection, then try again. " +
    "Your text was not sent anywhere. If the problem continues, try a recent desktop browser.";
}

async function analyzeTexts(texts) {
  const classifier = await getClassifier();
  const rawResults = await classifier(texts);
  const list = Array.isArray(rawResults) ? rawResults : [rawResults];
  return texts.map((text, index) => normalizeResult(list[index], text));
}

function labelBadge(label) {
  const span = document.createElement("span");
  span.className = `badge badge-${label.toLowerCase()}`;
  span.textContent = label;
  return span;
}

function renderSingleResult(result) {
  singleResult.replaceChildren();
  const heading = document.createElement("p");
  heading.className = "result-line";
  heading.append(labelBadge(result.label));
  const confidence = document.createElement("span");
  confidence.textContent = `Confidence: ${formatConfidence(result.score)}`;
  heading.append(confidence);

  const bar = document.createElement("div");
  bar.className = "confidence-bar";
  const fill = document.createElement("div");
  fill.className = `confidence-fill fill-${result.label.toLowerCase()}`;
  fill.style.width = formatConfidence(result.score);
  bar.append(fill);

  const note = document.createElement("p");
  note.className = "muted";
  note.textContent = "Confidence is the model's own estimate, not a guarantee that the label is correct.";

  singleResult.append(heading, bar, note);
}

async function handleSingle() {
  const validation = validateText(singleInput.value);
  if (!validation.ok) {
    setStatus(validation.error, "error");
    singleInput.focus();
    return;
  }
  setBusy(true);
  try {
    const [result] = await analyzeTexts([validation.text]);
    renderSingleResult(result);
    setStatus("Model ready. Analysis runs locally in your browser.", "ready");
  } catch (error) {
    setStatus(modelErrorMessage(error), "error");
  } finally {
    setBusy(false);
  }
}

function renderBatchResults(results) {
  batchTableBody.replaceChildren();
  for (const result of results) {
    const row = document.createElement("tr");
    const textCell = document.createElement("td");
    textCell.textContent = result.text;
    const labelCell = document.createElement("td");
    labelCell.append(labelBadge(result.label));
    const confidenceCell = document.createElement("td");
    confidenceCell.textContent = formatConfidence(result.score);
    row.append(textCell, labelCell, confidenceCell);
    batchTableBody.append(row);
  }

  const summary = summarizeResults(results);
  batchSummary.textContent =
    `${summary.total} texts analyzed: ${summary.positive} positive, ` +
    `${summary.negative} negative` +
    (summary.unknown > 0 ? `, ${summary.unknown} unknown` : "") +
    `. Average confidence: ${formatConfidence(summary.averageConfidence)}.`;
  downloadButton.disabled = results.length === 0;
}

async function handleBatch() {
  const parsed = parseBatchInput(batchInput.value);
  if (!parsed.ok) {
    setStatus(parsed.error, "error");
    batchInput.focus();
    return;
  }
  setBusy(true);
  try {
    lastBatchResults = await analyzeTexts(parsed.texts);
    renderBatchResults(lastBatchResults);
    setStatus("Model ready. Analysis runs locally in your browser.", "ready");
  } catch (error) {
    setStatus(modelErrorMessage(error), "error");
  } finally {
    setBusy(false);
  }
}

function downloadCsv() {
  const blob = new Blob([resultsToCsv(lastBatchResults)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "sentiment-results.csv";
  link.click();
  URL.revokeObjectURL(url);
}

// Prefilled examples: clicking one fills the single-text box.
for (const example of EXAMPLES) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "example-chip";
  button.textContent = example;
  button.addEventListener("click", () => {
    singleInput.value = example;
    singleInput.focus();
  });
  exampleList.append(button);
}

singleInput.value = EXAMPLES[0];
batchInput.value = EXAMPLES.join("\n");

// Import a local .txt file into the batch box. The file is read in the
// browser only; nothing is uploaded. Validation reuses parseBatchInput so
// the 50-line / 2,000-character limits apply exactly as for pasted text.
async function handleBatchFile() {
  const file = batchFileInput.files?.[0];
  if (!file) return;
  try {
    const text = normalizeImportedText(await file.text());
    const parsed = parseBatchInput(text);
    if (!parsed.ok) {
      setStatus(`Could not import ${file.name}: ${parsed.error}`, "error");
      return;
    }
    batchInput.value = parsed.texts.join("\n");
    setStatus(`Imported ${parsed.texts.length} lines from ${file.name}. Review them, then choose Analyze batch.`, "ready");
    batchInput.focus();
  } catch {
    setStatus("That file could not be read. Please try a plain .txt file.", "error");
  } finally {
    batchFileInput.value = "";
  }
}

singleButton.addEventListener("click", handleSingle);
batchButton.addEventListener("click", handleBatch);
downloadButton.addEventListener("click", downloadCsv);
batchFileInput.addEventListener("change", handleBatchFile);
setStatus("Model not loaded yet. It downloads on your first analysis, then runs locally.", "idle");
