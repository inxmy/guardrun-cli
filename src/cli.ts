#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseRules } from './rules.ts';
import { evaluateAll, summarize } from './evaluate.ts';
import type { SampleRecord } from './types.ts';

interface Options {
  samplesPath: string;
  rulesPath: string;
  json: boolean;
}

function usage(): string {
  return 'usage: guardrun samples.jsonl --rules rules.ini [--json]';
}

function parseArgs(argv: string[]): Options {
  let samplesPath = '';
  let rulesPath = '';
  let json = false;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--rules') {
      rulesPath = argv[index + 1] ?? '';
      index += 1;
    } else if (arg === '--json') {
      json = true;
    } else if (arg === '--help') {
      throw new Error(usage());
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown option: ${arg}`);
    } else if (samplesPath === '') {
      samplesPath = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  if (samplesPath === '' || rulesPath === '') throw new Error(usage());
  return { samplesPath, rulesPath, json };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function loadSamples(path: string): SampleRecord[] {
  const text = readFileSync(path, 'utf8');
  const samples: SampleRecord[] = [];
  const lines = text.split(String.fromCharCode(10));
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === '') continue;
    const parsed: unknown = JSON.parse(line);
    if (!isRecord(parsed) || typeof parsed.id !== 'string' || typeof parsed.output !== 'string') {
      throw new Error(`invalid sample line: ${line}`);
    }
    samples.push({ id: parsed.id, output: parsed.output });
  }
  if (samples.length === 0) throw new Error('no samples found');
  return samples;
}

function main(): number {
  try {
    const options = parseArgs(process.argv.slice(2));
    const rules = parseRules(readFileSync(resolve(options.rulesPath), 'utf8'));
    const samples = loadSamples(resolve(options.samplesPath));
    const summary = summarize(evaluateAll(rules, samples));
    if (options.json) {
      console.log(JSON.stringify(summary, null, 2));
    } else {
      console.log(`checked ${summary.total} rule checks`);
      console.log(`passed ${summary.passed}, failed ${summary.failed}`);
      for (const failure of summary.failures) {
        console.log(`- ${failure.sampleId} ${failure.rule}: ${failure.detail}`);
      }
    }
    return summary.failed === 0 ? 0 : 1;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    return 2;
  }
}

process.exitCode = main();
