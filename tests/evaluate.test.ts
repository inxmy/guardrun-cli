import test from 'node:test';
import assert from 'node:assert/strict';
import { parseRules } from '../src/rules.ts';
import { evaluateAll, evaluateRule, summarize } from '../src/evaluate.ts';
import type { SampleRecord } from '../src/types.ts';

const samples: SampleRecord[] = [
  { id: 'backup-ok', output: 'backup complete: 42 pages copied' },
  { id: 'backup-short', output: 'ok' },
  { id: 'backup-long', output: 'backup complete after retry and verification' },
];

test('parses regex and length rules', () => {
  const rules = parseRules(`
[no-error]
kind=regex
pattern=error|failed
flags=i
must_match=false

[short-message]
kind=length
max=40
`);
  assert.equal(rules.length, 2);
  assert.equal(rules[0]?.kind, 'regex');
  assert.equal(rules[1]?.kind, 'length');
});

test('rejects rules without a kind', () => {
  assert.throws(() => parseRules(`[broken]
pattern=error`), /unknown kind/);
});

test('rejects length rules without bounds', () => {
  assert.throws(() => parseRules(`[empty]
kind=length`), /needs min or max/);
});

test('rejects invalid regex patterns', () => {
  assert.throws(() => parseRules(`[bad]
kind=regex
pattern=[
`), /invalid pattern/);
});

test('rejects length rules where min exceeds max', () => {
  assert.throws(() => parseRules(`[bad]
kind=length
min=10
max=4
`), /min greater than max/);
});

test('regex rule passes when the forbidden pattern is absent', () => {
  const rule = parseRules(`[no-error]
kind=regex
pattern=error
flags=i
must_match=false`)[0];
  assert.ok(rule);
  const result = evaluateRule(rule, samples[0] as SampleRecord);
  assert.equal(result.passed, true);
});

test('regex rule fails when a forbidden pattern appears', () => {
  const rule = parseRules(`[no-error]
kind=regex
pattern=error
flags=i
must_match=false`)[0];
  assert.ok(rule);
  const result = evaluateRule(rule, { id: 'bad', output: 'ERROR: disk full' });
  assert.equal(result.passed, false);
});

test('length rule checks both bounds', () => {
  const rule = parseRules(`[message-size]
kind=length
min=2
max=10`)[0];
  assert.ok(rule);
  assert.equal(evaluateRule(rule, { id: 'ok', output: 'fine' }).passed, true);
  assert.equal(evaluateRule(rule, { id: 'short', output: 'x' }).passed, false);
  assert.equal(evaluateRule(rule, { id: 'long', output: 'too many words' }).passed, false);
});

test('summary counts failures and keeps details', () => {
  const rules = parseRules(`[no-error]
kind=regex
pattern=error
flags=i
must_match=false`);
  const results = evaluateAll(rules, samples);
  const summary = summarize(results);
  assert.equal(summary.total, 3);
  assert.equal(summary.passed, 3);
  assert.equal(summary.failed, 0);
  assert.deepEqual(summary.failures, []);
});

test('summary reports failed checks', () => {
  const rules = parseRules(`[message-size]
kind=length
max=5`);
  const results = evaluateAll(rules, samples);
  const summary = summarize(results);
  assert.equal(summary.total, 3);
  assert.equal(summary.failed, 2);
  assert.equal(summary.failures[0]?.sampleId, 'backup-ok');
});
