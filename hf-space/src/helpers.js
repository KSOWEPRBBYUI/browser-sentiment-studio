// Pure helper logic for Browser Sentiment Studio.
// This module has no browser or model dependencies so it can be unit tested.

export const MAX_TEXT_LENGTH = 2000;
export const MAX_BATCH_LINES = 50;

export const EXAMPLES = [
  "The checkout was quick and the support team solved my problem in minutes.",
  "The app crashed twice and I lost the document I was editing.",
  "I love how clear the new dashboard is. Everything is easy to find.",
  "The delivery was late, the box was damaged, and nobody replied to my email.",
];

/**
 * Validate a single piece of text before sending it to the model.
 * Returns { ok: true, text } with trimmed text, or { ok: false, error }.
 */
export function validateText(input) {
  if (typeof input !== "string" || input.trim() === "") {
    return { ok: false, error: "Please enter some text first." };
  }
  const text = input.trim();
  if (text.length > MAX_TEXT_LENGTH) {
    return {
      ok: false,
      error: `Text is too long (${text.length} characters). Please keep it under ${MAX_TEXT_LENGTH} characters.`,
    };
  }
  return { ok: true, text };
}

/**
 * Parse batch input: one text per line. Blank lines are ignored.
 * Returns { ok: true, texts } or { ok: false, error }.
 */
export function parseBatchInput(input) {
  if (typeof input !== "string" || input.trim() === "") {
    return { ok: false, error: "Please enter at least one line of text." };
  }
  const texts = input
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");

  if (texts.length === 0) {
    return { ok: false, error: "Please enter at least one line of text." };
  }
  if (texts.length > MAX_BATCH_LINES) {
    return {
      ok: false,
      error: `Too many lines (${texts.length}). Please analyze at most ${MAX_BATCH_LINES} lines at a time.`,
    };
  }
  const tooLong = texts.findIndex((text) => text.length > MAX_TEXT_LENGTH);
  if (tooLong !== -1) {
    return {
      ok: false,
      error: `Line ${tooLong + 1} is too long. Please keep each line under ${MAX_TEXT_LENGTH} characters.`,
    };
  }
  return { ok: true, texts };
}

/**
 * Normalize a raw model result ({ label, score }) into a safe display shape.
 * Unknown labels and out-of-range scores are handled defensively.
 */
export function normalizeResult(raw, text) {
  const rawLabel = typeof raw?.label === "string" ? raw.label.toUpperCase() : "";
  const label = rawLabel === "POSITIVE" || rawLabel === "NEGATIVE" ? rawLabel : "UNKNOWN";
  const numericScore = Number(raw?.score);
  const score = Number.isFinite(numericScore)
    ? Math.min(1, Math.max(0, numericScore))
    : 0;
  return { text: String(text ?? ""), label, score };
}

/** Format a 0-1 confidence score as a percentage string, e.g. 0.923 -> "92.3%". */
export function formatConfidence(score) {
  const numericScore = Number(score);
  if (!Number.isFinite(numericScore)) return "0.0%";
  const clamped = Math.min(1, Math.max(0, numericScore));
  return `${(clamped * 100).toFixed(1)}%`;
}

/** Escape one CSV field according to RFC 4180 quoting rules. */
export function escapeCsvField(value) {
  const text = String(value ?? "");
  if (/[",\r\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}

/**
 * Convert normalized results into a CSV string with a header row.
 * Example row: "I loved it",POSITIVE,0.9900
 */
export function resultsToCsv(results) {
  const rows = [["text", "label", "confidence"]];
  for (const result of results ?? []) {
    rows.push([
      escapeCsvField(result.text),
      escapeCsvField(result.label),
      Number(result.score ?? 0).toFixed(4),
    ]);
  }
  return rows.map((row) => row.join(",")).join("\n") + "\n";
}

/** Summarize batch results into counts and the average confidence. */
export function summarizeResults(results) {
  const list = results ?? [];
  const summary = {
    total: list.length,
    positive: 0,
    negative: 0,
    unknown: 0,
    averageConfidence: 0,
  };
  let scoreSum = 0;
  for (const result of list) {
    if (result.label === "POSITIVE") summary.positive += 1;
    else if (result.label === "NEGATIVE") summary.negative += 1;
    else summary.unknown += 1;
    scoreSum += Number(result.score) || 0;
  }
  summary.averageConfidence = list.length === 0 ? 0 : scoreSum / list.length;
  return summary;
}

/** Strip a UTF-8 BOM from imported text so the first line stays clean. */
export function normalizeImportedText(input) {
  return typeof input === "string" ? input.replace(/^\uFEFF/, "") : "";
}
