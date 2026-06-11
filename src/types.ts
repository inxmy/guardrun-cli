export type RuleKind = 'regex' | 'length';

export interface RegexRule {
  name: string;
  kind: 'regex';
  pattern: string;
  flags: string;
  mustMatch: boolean;
}

export interface LengthRule {
  name: string;
  kind: 'length';
  min: number | null;
  max: number | null;
}

export type GuardRule = RegexRule | LengthRule;

export interface SampleRecord {
  id: string;
  output: string;
}

export interface RuleResult {
  rule: string;
  sampleId: string;
  passed: boolean;
  detail: string;
}

export interface Summary {
  total: number;
  passed: number;
  failed: number;
  failures: RuleResult[];
}
