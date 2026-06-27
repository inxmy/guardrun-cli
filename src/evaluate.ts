import type { GuardRule, RuleResult, SampleRecord, Summary } from './types.ts';

function evaluateRegex(rule: GuardRule, sample: SampleRecord): RuleResult {
  if (rule.kind !== 'regex') throw new Error('expected regex rule');
  const expression = new RegExp(rule.pattern, rule.flags);
  const matched = expression.test(sample.output);
  return {
    rule: rule.name,
    sampleId: sample.id,
    passed: matched === rule.mustMatch,
    detail: matched ? 'pattern matched' : 'pattern did not match',
  };
}

function evaluateLength(rule: GuardRule, sample: SampleRecord): RuleResult {
  if (rule.kind !== 'length') throw new Error('expected length rule');
  const length = Array.from(sample.output).length;
  const aboveMin = rule.min === null || length >= rule.min;
  const belowMax = rule.max === null || length <= rule.max;
  const passed = aboveMin && belowMax;
  return {
    rule: rule.name,
    sampleId: sample.id,
    passed,
    detail: `length ${length}`,
  };
}

export function evaluateRule(rule: GuardRule, sample: SampleRecord): RuleResult {
  if (rule.kind === 'regex') return evaluateRegex(rule, sample);
  return evaluateLength(rule, sample);
}

export function evaluateAll(rules: GuardRule[], samples: SampleRecord[]): RuleResult[] {
  const results: RuleResult[] = [];
  for (const sample of samples) {
    for (const rule of rules) {
      results.push(evaluateRule(rule, sample));
    }
  }
  return results;
}

export function summarize(results: RuleResult[]): Summary {
  const failures = results.filter((result) => !result.passed);
  return {
    total: results.length,
    passed: results.length - failures.length,
    failed: failures.length,
    failures,
  };
}
