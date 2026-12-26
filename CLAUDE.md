# CLAUDE.md

@context/conventions.md
@context/structure.md

Claude Code must follow this file as its highest-priority instruction.

## Workflow

- At startup, check the target Issue (`status: open`) in `issues/`.
- Before implementing, read `context/conventions.md` and `context/structure.md` to learn the conventions and structure.
- For implementation, verification and PR creation, follow the steps of the global `pr-workflow` skill (`~/.claude/skills/pr-workflow/SKILL.md`).
- The executor is responsible only up to reading the Issue, implementing and opening a PR. npm publish is done by CI (`.github/workflows/release.yml`), triggered by a `v*` tag push. Deploy, merge and tag push are done by the user.

## Commands

```bash
npm ci             # setup
npm run typecheck  # type check (tsc -b --force)
npm run test       # run all Vitest tests
npm run build      # build all packages (tsc -b)
```

Single test:

```bash
npx vitest run packages/handler/test/chat/graph.test.ts
```

Manual verification (dev harness; detailed steps in `packages/handler/dev/README.md`):

```bash
cd packages/handler/dev
npx wrangler dev --config "$(pwd)/wrangler.jsonc" --port 8799
```

The Gemini API key goes in `packages/handler/dev/.dev.vars` (gitignored; see `.dev.vars.example`).

## Architecture essentials

- Knowledge is **generated in full at build time** (full-context/CAG; no retrieval): `folio-agent-ingest` builds knowledge.json from the user site's `dist/` + `knowledge/`.
- At runtime there is one LangGraph StateGraph: `input_guard → (if within the rate limit) route → generate → check_answer → log`. If `check_answer` finds an answer format violation, it points it out and returns to `generate` only once; if it still violates, `fallback` reduces it to text only. All external dependencies (D1 / Gemini) are received by injection into factories.
- Only the content of the text is left to the LLM; the answer format and link targets are checked by code (`docs/design-decisions.md`「LLM の出力をコードで検査し、差し戻す理由」). The answer format is defined in `chat/answer/contract.ts`.
- D1 `chat_logs` serves as both the log and the rate limit counter. `answer_violations` records answer format violations and holds no visitor input.
- `docs/design-decisions.md` is authoritative for design decisions (README's Design Decisions is its digest). If the implementation disagrees with it, point that out.

## 検証手段

| Target | Command |
|---|---|
| Types | `npm run typecheck` |
| Logic | `npm run test` |
| Run check (with D1 / Gemini) | dev harness (run by the user; describe in the PR's `## 検証手順`) |
| LLM answers (real Gemini) | `npm run eval -- --knowledge … --question "…"`. For changes touching LLM input or output, run it before opening the PR and paste the result into the PR. Choose questions to fit the change (key in `packages/handler/dev/.dev.vars`) |

## Guarantees

What the public surface promises is written as `// Guarantee: <one English sentence>` right before the test that holds it. It covers the functions, constants and Web Component re-exported by `src/index.ts` of `packages/handler` and `packages/widget`, and the `bin` CLIs of `packages/handler`. Internal functions that are not re-exported there are not guarantees, except that how ingest and `folio-agent-sync-github` collect and fetch GitHub READMEs is covered, since it is observable from outside. Page appearance and behavior checked by eye, type checks and the real-Gemini check `npm run eval` are not guarantees.

- Before adding, changing or removing a guarantee, put the English sentence and its Japanese translation in the issue's 保証 section and get the user's approval
- After editing the comments, regenerate `docs/guarantees.md` with `python3 .claude/scripts/guarantees.py list --write`. Do not edit it by hand
- Before committing, run `python3 .claude/scripts/guarantees.py changed` and ask the user about any existing guarantee it reports that was not approved
