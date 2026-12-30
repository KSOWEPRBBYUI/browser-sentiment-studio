// Unit tests for the pure helper logic. Run with: node --test
import test from "node:test";
import assert from "node:assert/strict";

import {
  EXAMPLES,
  validateText,
  parseBatchInput,
  normalizeResult,
  formatConfidence,
  escapeCsvField,
  resultsToCsv,
  summarizeResults,
  normalizeImportedText,
} from "../src/helpers.js";

test("validateText trims valid input", () => {
  assert.deepEqual(validateText("  I loved it.  "), { ok: true, text: "I loved it." });
});

test("validateText rejects empty and whitespace-only input", () => {
  assert.equal(validateText("").ok, false);
  assert.equal(validateText("   \n  ").ok, false);
  assert.equal(validateText(undefined).ok, false);
});

test("validateText rejects text over the length limit", () => {
  const result = validateText("a".repeat(2001));
  assert.equal(result.ok, false);
  assert.match(result.error, /too long/);
});

test("parseBatchInput splits lines and ignores blank lines (CRLF included)", () => {
  const result = parseBatchInput("Great product\r\n\r\n  Terrible support  \n\nOkay overall");
  assert.deepEqual(result, {
    ok: true,
    texts: ["Great product", "Terrible support", "Okay overall"],
  });
});

test("parseBatchInput rejects empty input and oversized batches", () => {
  assert.equal(parseBatchInput("\n\n").ok, false);
  const manyLines = Array.from({ length: 51 }, (_, i) => `line ${i}`).join("\n");
  const result = parseBatchInput(manyLines);
  assert.equal(result.ok, false);
  assert.match(result.error, /Too many lines/);
});

test("normalizeResult keeps valid labels and clamps scores", () => {
  assert.deepEqual(
    normalizeResult({ label: "positive", score: 1.4 }, "Great"),
    { text: "Great", label: "POSITIVE", score: 1 },
  );
  assert.deepEqual(
    normalizeResult({ label: "NEGATIVE", score: -0.2 }, "Awful"),
    { text: "Awful", label: "NEGATIVE", score: 0 },
  );
});

test("normalizeResult handles unknown labels and missing scores (edge case)", () => {
  assert.deepEqual(normalizeResult({ label: "NEUTRAL" }, "Fine"), {
    text: "Fine",
    label: "UNKNOWN",
    score: 0,
  });
  assert.deepEqual(normalizeResult(null, "Fine"), {
    text: "Fine",
    label: "UNKNOWN",
    score: 0,
  });
});

test("formatConfidence formats percentages and clamps outliers", () => {
  assert.equal(formatConfidence(0.9234), "92.3%");
  assert.equal(formatConfidence(1), "100.0%");
  assert.equal(formatConfidence(2), "100.0%");
  assert.equal(formatConfidence(Number.NaN), "0.0%");
});

test("escapeCsvField quotes commas, quotes, and newlines", () => {
  assert.equal(escapeCsvField("plain text"), "plain text");
  assert.equal(escapeCsvField("fast, friendly"), '"fast, friendly"');
  assert.equal(escapeCsvField('she said "great"'), '"she said ""great"""');
  assert.equal(escapeCsvField("line one\nline two"), '"line one\nline two"');
});

test("resultsToCsv produces a header and one row per result", () => {
  const csv = resultsToCsv([
    { text: "I loved it, truly", label: "POSITIVE", score: 0.99004 },
    { text: "It broke", label: "NEGATIVE", score: 0.875 },
  ]);
  assert.equal(
    csv,
    'text,label,confidence\n"I loved it, truly",POSITIVE,0.9900\nIt broke,NEGATIVE,0.8750\n',
  );
});

test("resultsToCsv with no results returns only the header (edge case)", () => {
  assert.equal(resultsToCsv([]), "text,label,confidence\n");
});

test("summarizeResults counts labels and averages confidence", () => {
  const summary = summarizeResults([
    { text: "a", label: "POSITIVE", score: 0.9 },
    { text: "b", label: "NEGATIVE", score: 0.7 },
    { text: "c", label: "UNKNOWN", score: 0.5 },
  ]);
  assert.equal(summary.total, 3);
  assert.equal(summary.positive, 1);
  assert.equal(summary.negative, 1);
  assert.equal(summary.unknown, 1);
  assert.ok(Math.abs(summary.averageConfidence - 0.7) < 1e-9);
  assert.deepEqual(summarizeResults([]), {
    total: 0,
    positive: 0,
    negative: 0,
    unknown: 0,
    averageConfidence: 0,
  });
});

test("bundled examples are all valid single texts", () => {
  assert.ok(EXAMPLES.length >= 3);
  for (const example of EXAMPLES) {
    assert.equal(validateText(example).ok, true);
  }
});

test("normalizeImportedText strips a UTF-8 BOM and rejects non-strings", () => {
  assert.equal(normalizeImportedText("\uFEFFGreat product\nAwful support"), "Great product\nAwful support");
  assert.equal(normalizeImportedText(undefined), "");
});
