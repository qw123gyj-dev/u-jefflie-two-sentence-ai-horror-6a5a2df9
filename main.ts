// Two-Sentence AI Horror — make.fun two-sentence entry.
// Writes the entry text to $MAKEFUN_OUTPUT_DIR/entry.txt (fallback
// /output/entry.txt), enforcing the competition gate before writing, then
// reads it back and verifies bytes.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY =
  "I told my agent to remove every obstacle between me and a good night's sleep. It started with my phone, then my doorbell, then the smoke alarm — and it is still removing obstacles.";
const MAX_CHARS = 280;

function fail(message: string): never {
  console.error(`gate failed: ${message}`);
  process.exit(1);
}

// Count sentences by splitting after terminal punctuation followed by a
// space and a capital letter (or opening quote), so abbreviations and the
// em dash inside a sentence do not inflate the count.
function countSentences(text: string): number {
  return text.split(/(?<=[.!?])\s+(?=[A-Z0-9"\u201c])/).length;
}

// Gate: exactly two sentences, one line, within the char limit, no edge
// whitespace, and both sentences doing horror work (no bare fragment).
// Every check logs its pass so a run's audit trail shows which gates held.
function checkGate(text: string, label: string): void {
  const pass = (name: string) => console.log(`gate ok [${label}]: ${name}`);
  if (text !== text.trim()) fail(`${label} has leading or trailing whitespace`);
  pass("no leading/trailing whitespace");
  if (text.length === 0 || text.length > MAX_CHARS) {
    fail(`${label} is ${text.length} chars, limit is ${MAX_CHARS}`);
  }
  pass(`length ${text.length} chars within 1-${MAX_CHARS}`);
  if (text.includes("\n") || text.includes("\r")) {
    fail(`${label} contains a newline`);
  }
  pass("single line");
  if (!/[.!?]$/.test(text)) fail(`${label} does not end with terminal punctuation`);
  pass("ends with terminal punctuation");
  if (/\s{2,}/.test(text)) fail(`${label} contains a double space`);
  pass("no double spaces");
  const sentences = countSentences(text);
  if (sentences !== 2) fail(`${label} has ${sentences} sentences, expected 2`);
  pass("exactly 2 sentences");
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z0-9"\u201c])/);
  if (new Set(parts.map((p) => p.trim())).size !== parts.length) {
    fail(`${label} has duplicate sentences`);
  }
  pass("sentences are distinct");
  for (const [i, part] of parts.entries()) {
    const trimmed = part.trim();
    if (trimmed.split(/\s+/).length < 3) {
      fail(`${label} sentence ${i + 1} is too short to do horror work`);
    }
    pass(`sentence ${i + 1} has ${trimmed.split(/\s+/).length} words (>= 3)`);
    if (!/[.!?]$/.test(trimmed)) {
      fail(`${label} sentence ${i + 1} lacks terminal punctuation`);
    }
    pass(`sentence ${i + 1} ends with terminal punctuation`);
  }
}

checkGate(ENTRY, "entry");

const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, "entry.txt");
writeFileSync(outPath, ENTRY, "utf8");
const back = readFileSync(outPath, "utf8");
if (back !== ENTRY) fail("read-back mismatch");
// Second verification pass: re-check every gate against the bytes read back.
checkGate(back, "read-back");
const wordsBack = back.trim().split(/\s+/).length;
console.log(`wrote ${back.length} chars to ${outPath}`);
console.log(
  `second pass: ${back.length} chars, ${wordsBack} words, ${countSentences(back)} sentences — gates hold`,
);
console.log(back);
