# CLAUDE.md

Claude Code must follow this file as its highest-priority instruction.

## Workflow

- The executor only implements and opens a PR. CI (`.github/workflows/release.yml`) publishes to npm when a `v*` tag is pushed. The user deploys, merges and pushes tags.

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

- All knowledge is **generated at build time** (full-context/CAG; no retrieval): `folio-agent-ingest` builds knowledge.json from the user site's `dist/` + `knowledge/`.
- At runtime there is one LangGraph StateGraph: `input_guard → (if within the rate limit) route → generate → check_answer → log`. If `check_answer` finds an answer format violation, it points it out and returns to `generate` only once; if it still violates, `fallback` reduces it to text only. All external dependencies (D1 / Gemini) are received by injection into factories.
- Only the content of the text is left to the LLM; the answer format and link targets are checked by code ("Why code checks the model's output and sends it back" in `docs/design-decisions.md`). The answer format is defined in `chat/answer/contract.ts`.
- D1 `chat_logs` serves as both the log and the rate limit counter. `answer_violations` records answer format violations and holds no visitor input.
- `docs/design-decisions.md` is authoritative for design decisions (the README's Design decisions section is its digest). If the implementation disagrees with it, point that out.

## Conventions

### Module layout

- npm workspaces monorepo. Two packages: `packages/handler` (chat handler + ingest CLI) and `packages/widget` (Web Component)
- ESM (`"type": "module"`) + TypeScript project references (`tsc -b`). Write relative imports **with the `.js` extension** (NodeNext resolution)
- Only `dist/` is distributed (`files: ["dist"]`). `packages/handler/dev/` is a throwaway verification harness not published to npm

### Dependency injection

- Do not import external dependencies (D1, Gemini) directly; **pass them to the factory that assembles the function** (`createChatHandler(config)` / `buildChatGraph(deps)` / `createGeminiGenerator(config)`)
- Tests substitute fakes (`test/chat/fake-d1.ts`). Do not write connections to real services in tests

### Naming

- Files: kebab-case (`rate-limit.ts` / `html-to-text.ts`)
- Functions and variables: camelCase. Factories are `create*` / `build*`, Web Component registration is `define*`
- Constants: UPPER_SNAKE_CASE (`MAX_INPUT_LENGTH` / `DEFAULT_RATE_LIMIT_CONFIG` / `WIDGET_STYLES`)
- Types are gathered per module in `types.ts` as interfaces / unions. The only class is the Web Component (private members are `#` fields)

### Public API

- A package's public surface is exactly the re-exports of `src/index.ts`. Do not let consumers import internal modules directly

### Wording

- Visitor-facing messages (system prompt, routing keywords, error text, disclosure text, limit notice) are held as constants in code, in per-language tables (`Record<Language, ...>`, `Language = "ja" | "en"`). The default is Japanese (`DEFAULT_LANGUAGE` / falls back to `ja` when the attribute is unset)

### Tests

- Vitest. `test/` mirrors `src/` (`src/chat/graph.ts` ↔ `test/chat/graph.test.ts`)
- Time-dependent logic (rate limit, log) takes `now: Date` as an argument, and tests inject fixed values

## 検証手段

| Target | Command |
|---|---|
| Types | `npm run typecheck` |
| Logic | `npm run test` |
| Run check (with D1 / Gemini) | dev harness (run by the user; describe in the PR's `## 検証手順`) |
| LLM answers (real Gemini) | `npm run eval -- --knowledge … --question "…"`. For changes touching LLM input or output, run it before opening the PR and paste the result into the PR. Choose questions to fit the change (key in `packages/handler/dev/.dev.vars`) |

## Guarantees

Write each promise the public surface makes as `// Guarantee: <one English sentence>` right before the test that holds it. The public surface covers the functions, constants and Web Component re-exported by `src/index.ts` of `packages/handler` and `packages/widget`, and the `bin` CLIs of `packages/handler`. Internal functions that are not re-exported there are not guarantees. The one exception is how ingest and `folio-agent-sync-github` collect and fetch GitHub READMEs, which is covered because it is observable from outside. Page appearance and behavior checked by eye, type checks and the real-Gemini check `npm run eval` are not guarantees.

- Before adding, changing or removing a guarantee, put the English sentence and its Japanese translation in the issue's 保証 section and get the user's approval
- After editing the comments, regenerate `docs/guarantees.md` with `python3 .claude/scripts/guarantees.py list --write`. Do not edit it by hand
- Before committing, run `python3 .claude/scripts/guarantees.py changed` and ask the user about any existing guarantee it reports that was not approved
