#!/usr/bin/env node
/**
 * Build the downloadable question bank for the content site.
 *
 *   node scripts/build-remote-content.mjs <out-dir> [--tests tests.json]
 *
 * Reads content/{general,airframe,powerplant}.json (plus any extra tests
 * listed in --tests: [{ id, label, examQuestions, examMinutes, passMark,
 * file: "path/to/questions.json" }]) and writes <out-dir>/manifest.json and
 * one <id>.json per test. Copy <out-dir> to amp-test-prep/content/ (repo root) in
 * the teemopower.github.io repo and push; installed apps pick it up on next
 * launch. The manifest version is one higher than the published one (read
 * from <out-dir>/manifest.json if present) and the bundled one.
 *
 * Checks the same rules the app enforces, and refuses to publish a bank
 * that drops or reorders questions already published.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const [outArg, ...rest] = process.argv.slice(2);
if (!outArg) {
  console.error('usage: node scripts/build-remote-content.mjs <out-dir> [--tests tests.json]');
  process.exit(1);
}
const out = resolve(outArg);
const extraPath = rest[0] === '--tests' ? rest[1] : null;
const read = (p) => JSON.parse(readFileSync(p, 'utf8'));
const ID = /^[a-z0-9][a-z0-9-]{1,31}$/;

const tests = [
  { id: 'general', label: 'General', examQuestions: 60, examMinutes: 120, passMark: 0.7, file: 'content/general.json' },
  { id: 'airframe', label: 'Airframe', examQuestions: 100, examMinutes: 120, passMark: 0.7, file: 'content/airframe.json' },
  { id: 'powerplant', label: 'Powerplant', examQuestions: 100, examMinutes: 120, passMark: 0.7, file: 'content/powerplant.json' },
];
if (extraPath) {
  for (const t of read(extraPath)) {
    const i = tests.findIndex((x) => x.id === t.id);
    if (i >= 0) tests[i] = { ...tests[i], ...t };
    else tests.push(t);
  }
}
if (tests.length > 12) throw new Error('the app accepts at most 12 tests');

const text = (v) => typeof v === 'string' && v.trim() !== '' && v.length <= 4000;
function check(q, testId) {
  const p = [];
  if (!text(q.id) || q.id.length > 80) p.push('id');
  if (q.test !== testId) p.push(`test must be "${testId}"`);
  if (!text(q.area)) p.push('area');
  if (q.areaCode !== null && typeof q.areaCode !== 'string') p.push('areaCode');
  if (!text(q.stem)) p.push('stem');
  if (!Array.isArray(q.options) || q.options.length !== 3 || !q.options.every(text)) p.push('options (exactly 3)');
  if (![0, 1, 2].includes(q.correctIndex)) p.push('correctIndex');
  if (!text(q.explanation)) p.push('explanation');
  if (!text(q.citation)) p.push('citation');
  return p;
}

const previous = existsSync(join(out, 'manifest.json')) ? read(join(out, 'manifest.json')) : null;
const bundledVersion = read('content/manifest.json').version;
const version = Math.max(bundledVersion, previous?.version ?? 0) + 1;

mkdirSync(out, { recursive: true });
let failed = false;
const manifestTests = [];
const pending = [];
for (const t of tests) {
  if (!ID.test(t.id)) throw new Error(`bad test id "${t.id}"`);
  for (const k of ['examQuestions', 'examMinutes']) if (!Number.isInteger(t[k]) || t[k] < 1) throw new Error(`${t.id}: ${k}`);
  if (!(t.passMark > 0 && t.passMark <= 1)) throw new Error(`${t.id}: passMark must be 0–1`);
  const questions = read(t.file);
  const seen = new Set();
  questions.forEach((q, i) => {
    const p = check(q, t.id);
    if (seen.has(q.id)) p.push('duplicate id');
    seen.add(q.id);
    if (p.length) {
      failed = true;
      console.error(`${t.file} #${i} ${q.id ?? ''}: ${p.join(', ')}`);
    }
  });
  const name = `${t.id}.json`;
  const prevFile = join(out, name);
  if (existsSync(prevFile)) {
    const prevIds = read(prevFile).map((q) => q.id);
    const mismatch = prevIds.findIndex((id, i) => questions[i]?.id !== id);
    if (mismatch >= 0) {
      failed = true;
      console.error(`${t.id}: published question ${prevIds[mismatch]} moved or was removed (position ${mismatch}). Append new questions at the end.`);
    }
  }
  const json = JSON.stringify(questions);
  if (json.length > 8_000_000) throw new Error(`${name} is over 8 MB`);
  pending.push([prevFile, json]);
  manifestTests.push({ id: t.id, label: t.label, examQuestions: t.examQuestions, examMinutes: t.examMinutes, passMark: t.passMark, file: name });
  console.log(`${t.id}: ${questions.length} questions`);
}
if (failed) {
  console.error('\nNothing written. Fix the problems above and run again.');
  process.exit(1);
}
for (const [file, json] of pending) writeFileSync(file, json);
writeFileSync(join(out, 'manifest.json'), JSON.stringify({ schema: 1, version, tests: manifestTests }, null, 2) + '\n');
console.log(`\nWrote manifest v${version} to ${out}`);
