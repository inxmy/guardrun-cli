import type { GuardRule, LengthRule, RegexRule } from './types.ts';

interface SectionDraft {
  name: string;
  values: Map<string, string>;
}

function parseBoolean(value: string, field: string): boolean {
  if (value === 'true') return true;
  if (value === 'false') return false;
  throw new Error(`${field} must be true or false`);
}

function parseBound(value: string | undefined, field: string): number | null {
  if (value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 0) {
    throw new Error(`${field} must be a non-negative integer`);
  }
  return parsed;
}

function finishRegex(draft: SectionDraft): RegexRule {
  const pattern = draft.values.get('pattern');
  if (!pattern) throw new Error(`rule ${draft.name} is missing pattern`);
  const flags = draft.values.get('flags') ?? '';
  try {
    new RegExp(pattern, flags);
  } catch (error) {
    throw new Error(`rule ${draft.name} has an invalid pattern`);
  }
  const mustMatch = parseBoolean(
    draft.values.get('must_match') ?? 'true',
    `${draft.name}.must_match`,
  );
  return { name: draft.name, kind: 'regex', pattern, flags, mustMatch };
}

function finishLength(draft: SectionDraft): LengthRule {
  const min = parseBound(draft.values.get('min'), `${draft.name}.min`);
  const max = parseBound(draft.values.get('max'), `${draft.name}.max`);
  if (min === null && max === null) {
    throw new Error(`rule ${draft.name} needs min or max`);
  }
  if (min !== null && max !== null && min > max) {
    throw new Error(`rule ${draft.name} has min greater than max`);
  }
  return { name: draft.name, kind: 'length', min, max };
}

function finishRule(draft: SectionDraft): GuardRule {
  const kind = draft.values.get('kind');
  if (kind === 'regex') return finishRegex(draft);
  if (kind === 'length') return finishLength(draft);
  throw new Error(`rule ${draft.name} has unknown kind`);
}

export function parseRules(text: string): GuardRule[] {
  const lines = text.replaceAll(String.fromCharCode(13), '').split(String.fromCharCode(10));
  const rules: GuardRule[] = [];
  let draft: SectionDraft | null = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (line === '' || line.startsWith('#') || line.startsWith(';')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      if (draft !== null) rules.push(finishRule(draft));
      const name = line.slice(1, -1).trim();
      if (name === '') throw new Error('rule name cannot be empty');
      draft = { name, values: new Map() };
      continue;
    }
    if (draft === null) throw new Error('rule properties must follow a section');
    const equals = line.indexOf('=');
    if (equals <= 0) throw new Error(`invalid property line: ${line}`);
    const key = line.slice(0, equals).trim();
    const value = line.slice(equals + 1).trim();
    draft.values.set(key, value);
  }
  if (draft !== null) rules.push(finishRule(draft));
  if (rules.length === 0) throw new Error('no rules found');
  return rules;
}
