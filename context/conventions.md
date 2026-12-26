# conventions

## Module layout

- npm workspaces monorepo. Two packages: `packages/handler` (chat handler + ingest CLI) and `packages/widget` (Web Component)
- ESM (`"type": "module"`) + TypeScript project references (`tsc -b`). Write relative imports **with the `.js` extension** (NodeNext resolution)
- Only `dist/` is distributed (`files: ["dist"]`). `packages/handler/dev/` is a throwaway verification harness not published to npm

## Dependency injection

- Do not import external dependencies (D1, Gemini) directly; **pass them to the factory that assembles the function** (`createChatHandler(config)` / `buildChatGraph(deps)` / `createGeminiGenerator(config)`)
- Tests substitute fakes (`test/chat/fake-d1.ts`). Do not write connections to real services in tests

## Naming

- Files: kebab-case (`rate-limit.ts` / `html-to-text.ts`)
- Functions and variables: camelCase. Factories are `create*` / `build*`, Web Component registration is `define*`
- Constants: UPPER_SNAKE_CASE (`MAX_INPUT_LENGTH` / `DEFAULT_RATE_LIMIT_CONFIG` / `WIDGET_STYLES`)
- Types are gathered per module in `types.ts` as interfaces / unions. The only class is the Web Component (private members are `#` fields)

## Public API

- A package's public surface is exactly the re-exports of `src/index.ts`. Do not let consumers import internal modules directly

## Wording

- Visitor-facing messages (system prompt, routing keywords, error text, disclosure text, limit notice) are held as constants in code, in per-language tables (`Record<Language, ...>`, `Language = "ja" | "en"`). The default is Japanese (`DEFAULT_LANGUAGE` / falls back to `ja` when the attribute is unset)

## Tests

- Vitest. `test/` mirrors `src/` (`src/chat/graph.ts` ↔ `test/chat/graph.test.ts`)
- Time-dependent logic (rate limit, log) takes `now: Date` as an argument, and tests inject fixed values
