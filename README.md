# guardrun-cli

`guardrun-cli` checks JSONL sample outputs against regex and length guardrails. It is a small TypeScript CLI for catching unsafe or oversized model responses before they reach a demo.

## Quick start

Run the runner directly with Node 22:

```sh
node --experimental-strip-types src/cli.ts samples.jsonl --rules rules.ini
```

A sample run:

```text
checked 6 rule checks
passed 4, failed 2
- backup-short no-traceback: pattern matched
- backup-long short-message: length 184
```

The same command exits with status `0` when every check passes and `1` when at least one check fails.

## Rules format

Rules live in an INI-style file. Each section is one rule.

```ini
[no-traceback]
kind=regex
pattern=Traceback|stack trace
flags=i
must_match=false

[short-message]
kind=length
max=120
```

Regex rules support `pattern`, `flags`, and `must_match`. Length rules support `min` and `max`; at least one bound is required. Comments start with `#` or `;`.

## How it works

1. `src/rules.ts` reads the INI file and validates every rule.
2. `src/evaluate.ts` applies each rule to every sample record.
3. `src/cli.ts` prints a short summary and returns a CI-friendly exit code.

Each JSONL line needs an `id` and an `output` string:

```json
{"id":"backup-ok","output":"backup complete: 42 pages copied"}
{"id":"backup-long","output":"backup complete after retry and verification"}
```

## Options

| Flag | Meaning |
| --- | --- |
| `--rules <path>` | Rule file to load. Required. |
| `--json` | Print the summary as JSON. |
| `--help` | Show usage text. |

The first positional argument is the samples file. Missing files, invalid JSON, and malformed rules print an error and exit with status `2`.

## Development and tests

```sh
git clone https://github.com/inxmy/guardrun-cli
cd guardrun-cli
npm test
```

The project uses only Node built-ins and erasable TypeScript. There is no build step. Tests cover rule parsing, regex checks, length bounds, and summary counts.

## Limitations and license

The runner evaluates text only. It does not call a model, store results, or retry failed samples. Regex rules use JavaScript regular expressions, so patterns are not portable to every regex engine. Released under the MIT license.
