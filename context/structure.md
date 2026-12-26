# structure

## Directory layout

```
folio-agent/
├── scripts/
│   └── eval.mjs          # check the answer format with the real Gemini (npm run eval; run before PR and release)
├── packages/
│   ├── handler/              # @folio-agent/handler
│   │   ├── src/
│   │   │   ├── index.ts      # public API (the only re-export entry point)
│   │   │   ├── ingest/       # knowledge ingest (build time, runs on Node)
│   │   │   │   ├── cli.ts            # bin: folio-agent-ingest <config.json> <output.json>
│   │   │   │   ├── generate.ts       # scan dist + merge knowledge/ → KnowledgeDocument
│   │   │   │   ├── glob.ts           # include/exclude matcher for URL paths (picomatch)
│   │   │   │   ├── file-to-url.ts    # dist file path → URL path
│   │   │   │   ├── html-to-text.ts   # HTML → text extraction (node-html-parser)
│   │   │   │   ├── token-count.ts    # token count estimate and limit warning
│   │   │   │   ├── format.ts         # formatKnowledge (formats knowledge with titles and URLs for the prompt)
│   │   │   │   ├── github.ts         # collect GitHub repos from page links and fetch READMEs (network only when config.github is set)
│   │   │   │   └── types.ts          # IngestConfig / KnowledgeDocument etc.
│   │   │   ├── sync/         # CLIs that write snapshots (run on Node)
│   │   │   │   ├── cli.ts            # bin: folio-agent-sync-zenn <config.json> <output.json>
│   │   │   │   └── github-cli.ts     # bin: folio-agent-sync-github <config.json> <output.json> (run after the site build)
│   │   │   ├── init/         # setup CLI (runs on Node; arguments only, non-interactive)
│   │   │   │   ├── cli.ts            # bin: folio-agent-init (shows the plan and writes)
│   │   │   │   ├── options.ts        # argument parsing, merge with previous config, input validation, theme presets
│   │   │   │   └── writers.ts        # values → config JSON / theme CSS / API route template / build script / .dev.vars
│   │   │   └── chat/         # chat handler (runtime, on Workers)
│   │   │       ├── handler.ts        # createChatHandler: Request→Response (input validation, IP)
│   │   │       ├── graph.ts          # LangGraph StateGraph (input_guard → route → generate → check_answer → (rewrite / fallback) → log)
│   │   │       ├── route.ts          # keyword route classification (thoughts / works / inquiry)
│   │   │       ├── gemini.ts         # Gemini call only
│   │   │       ├── prompt/           # system prompt (text per language); the side that asks the LLM for the format
│   │   │       │   ├── index.ts          # buildSystemPrompt (assembles the parts below)
│   │   │       │   ├── persona.ts        # role, tone, length
│   │   │       │   ├── grounding.ts      # answer from knowledge only, invent nothing
│   │   │       │   ├── answer-format.ts  # answer format instructions
│   │   │       │   ├── routes.ts         # per-route instructions
│   │   │       │   └── correction.ts     # text that points out violations and asks for a rewrite
│   │   │       ├── answer/           # the side that checks the answer format (code verifies after generation)
│   │   │       │   ├── contract.ts       # answer format definition and violation detection (used by check_answer)
│   │   │       │   ├── fallback.ts       # last resort when the rewrite still violates (text only)
│   │   │       │   └── links.ts          # AnswerLink / collectAnswerLinks (links allowed to remain in answers)
│   │   │       ├── rate-limit.ts     # 10-minute / daily limits by COUNT on chat_logs
│   │   │       ├── log.ts            # INSERT into chat_logs
│   │   │       └── types.ts
│   │   ├── migrations/       # D1 schema (chat_logs / answer_violations)
│   │   ├── dev/              # manual verification harness (not on npm); wrangler dev + D1 local
│   │   └── test/             # mirrors src/; fake-d1.ts fakes D1
│   └── widget/               # @folio-agent/widget
│       ├── src/
│       │   ├── widget-element.ts  # <folio-agent-widget> Web Component (Shadow DOM)
│       │   ├── answer.ts          # renders the answer format to DOM (only links become <a>)
│       │   ├── styles.ts          # widget CSS (string constant)
│       │   ├── index.ts           # defineFolioAgentWidget export
│       │   └── types.ts
│       └── test/
├── README.md                 # usage docs + design decision digest
├── docs/
│   ├── design-decisions.md   # full design decisions (authoritative)
│   ├── usage.md              # manual setup steps and API details
│   └── release.md            # release steps (tag-driven + Trusted Publishing)
└── issues/                   # local Issue tracking
```

## Data flow

### Build time (knowledge generation)

```
user site's dist/ + knowledge/ directory
    ↓ folio-agent-ingest (glob select → html-to-text → token-count)
knowledge.json (KnowledgeDocument: pages[] + estimatedTokens + warnings[])
```

### Runtime (chat)

```
<folio-agent-widget endpoint="..." policy-href="...">
    ↓ POST {endpoint} { message }
createChatHandler (input validation: non-empty, up to 1000 chars / IP: CF-Connecting-IP)
    ↓ graph.invoke
input_guard (rate-limit: default 6 questions per 10 min, 12 per 12 h = COUNT on chat_logs)
    ├─ over → limit message → log
    └─ OK → route_message (keyword classification) → generate (Gemini + prompt with knowledge)
              ↓
            check_answer (checks the answer format; violations are recorded in answer_violations)
              ├─ conforms → log
              ├─ violation (1st) → point it out and return to generate
              └─ still violates after rewrite → fallback (text only) → log
    ↓
{ answer, route }
```

## External dependencies

| Dependency | Use | Injection point |
|---|---|---|
| D1 (`DB` binding) | chat_logs (log + rate limit counter), answer_violations (answer format violation records) | `ChatHandlerConfig.db` |
| Gemini API (`GEMINI_API_KEY`) | answer generation and rewrite; default model gemini-3.5-flash-lite | `createGeminiGenerator` |

## Verification harness (packages/handler/dev/)

`wrangler dev --port 8799` + local D1. Copy the widget build output into `public/` each time to reproduce the v1 same-deployment setup (README's Design Decisions). Steps are in `dev/README.md`.
