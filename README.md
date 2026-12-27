[🇬🇧 English](README.md) | [🇯🇵 日本語](README.ja.md)

# folio-agent

[![CI](https://github.com/yktsnet/folio-agent/actions/workflows/ci.yml/badge.svg)](https://github.com/yktsnet/folio-agent/actions/workflows/ci.yml)
[![npm version (widget)](https://img.shields.io/npm/v/@folio-agent/widget.svg)](https://www.npmjs.com/package/@folio-agent/widget)
[![npm version (handler)](https://img.shields.io/npm/v/@folio-agent/handler.svg)](https://www.npmjs.com/package/@folio-agent/handler)

npm packages that add a reception chatbot to a static site. The bot answers only from the site's own content. There is no search layer: the site's full text is bundled into the system prompt at build time (CAG). It runs on Cloudflare Workers.

<p>
  <img src="docs/widget-desktop.png" alt="Desktop: the panel opens at the bottom right with a question and its answer" width="640">
  <img src="docs/widget-mobile.png" alt="Mobile: opens full screen, matching the site's palette (Poimandres)" width="200">
</p>

## Quick start

### Prerequisites

- A Cloudflare account (Workers + D1)
- A static site that builds to `dist/`

### Setup

```bash
npm install @folio-agent/widget @folio-agent/handler
npx folio-agent-init --include "/,/works/**,/about" --contact-url https://example.com/contact
```

`folio-agent-init` is not interactive: from arguments alone it prepares the config file, an API route scaffold, the ingest step in your `build` script, and `.dev.vars`. Re-running keeps every value you don't pass. The Gemini API key is never taken as an argument; if the `GEMINI_API_KEY` environment variable is set, it is written to `.dev.vars`. Paste the snippet it prints at the end (the widget tag) into your site's layout, once.

The full option list (`npx folio-agent-init --help`), manual setup, and details on the config, handler, and widget are in [docs/usage.md](docs/usage.md). If you hand the setup to an AI agent, this README and docs/usage.md are all it needs to read.

## What it reads

On every build, folio-agent gathers the following into its knowledge. When you update the site, the knowledge follows, so you don't need to write separate content for the chatbot.

| Source | How it is gathered | Setting |
|---|---|---|
| Site pages | HTML in the built `dist/`, picked by URL glob | `include` / `exclude` |
| Supplementary Markdown | Placed in `knowledge/`, mirroring URL paths | `knowledgeDir` |
| Zenn articles | Published articles read from the Zenn CLI `articles/` directory, with no network request | `zenn` |
| GitHub repo READMEs | Fetches the READMEs of repos your pages link to. Listing a repo on your site is enough | `github` |

Zenn and GitHub are optional; omit them and they are not read. See "1. Knowledge generation" in [docs/usage.md](docs/usage.md) for the settings.

## How it works

- **Build time**: `folio-agent-ingest` converts the sources in the table above to text and writes `knowledge.json`, which ships in the same deployment as the site
- **Runtime**: the widget sends `POST /api/chat`, and the handler processes it in this order

```mermaid
flowchart TD
    Guard{"🛡️ input_guard<br/>rate limit check in D1"}
    Guard -->|"within limit"| Route["🧭 route_message<br/>keyword routing"]
    Guard -->|"exceeded"| Log["📝 log"]
    Route --> Generate{{"🤖 generate<br/>Gemini + knowledge.json"}}
    Generate --> Check{"🔍 check_answer<br/>check the answer format"}
    Check -->|"complies"| Log
    Check -->|"violation (1st)<br/>point it out, regenerate"| Generate
    Check -->|"still violates"| Fallback["📃 fallback<br/>reduce to plain text"]
    Fallback --> Log
    Check -.->|"record the violation"| Violations[("🗄️ D1: answer_violations")]
    Log --> D1[("🗄️ D1: chat_logs")]
```

The widget makes no network request until it is clicked. Its colors follow the site's light / dark scheme automatically, and setting three colors (`surface` / `text` / `accent`) is enough to change them.

## Tech stack

| Layer | Technology | Reason |
|---|---|---|
| Runtime | Cloudflare Workers + D1 | Free tier, `CF-Connecting-IP`, and D1 in one place, with no extra infrastructure |
| Flow | LangGraph.js (`StateGraph` only) | Expresses the guard → route → generate → check → (regenerate) → log branching and loop declaratively |
| Knowledge | CAG (no search) | For one site's worth of knowledge, a vector search stack is overkill |
| Knowledge selection | dist traversal + URL globs (`picomatch`) | No crawling; users only need to know their own site's URLs |
| Generation | Gemini API (default `gemini-3.5-flash-lite`) | A free tier that keeps an always-on bot at zero cost; the newest model whose free-tier quota (500 requests a day) is enough for a receptionist |
| Frontend | Web Components (Shadow DOM) | Works with any framework, with no CSS collisions |

## Design decisions

Only the key points. The full text, including what was rejected and when to revisit each decision, is in [docs/design-decisions.md](docs/design-decisions.md).

- **The model writes the prose, code checks the shape**: the answer format and what it may link to are not left to the prompt. After generation, `check_answer` checks them in code. A violation is pointed out to the model, which regenerates once, and whatever still breaks the format is reduced to plain text. Violations are recorded, and only common mistakes get handled in the prompt or in code
- **No search**: CAG is enough while the knowledge is small. We know where the boundary for switching to RAG is, and this project stays on the near side of it
- **Narrow target**: only static sites that build to `dist/` + Cloudflare Workers. Generalizing can wait until there are users
- **Gemini free tier by default**: visitors are told on the disclosure page that input may be used for training
- **One D1 table for conversation logs**: there is no consent button; a line below the input and a link to a details page inform visitors. The rate limit counts rows in the same log

## Scope

**Supported**

- Adding the chatbot to a static site that builds to `dist/` (Cloudflare Workers / Pages Functions)
- Build-time knowledge ingestion (the four sources in [What It Reads](#what-it-reads))
- Per-IP rate limiting and logging to D1

**Not supported**

- Sites without a static build, hosts other than Cloudflare
- Authentication, saved conversations, languages other than ja / en
- Answering what the knowledge doesn't cover (it declines and points to Contact)

[docs/guarantees.md](docs/guarantees.md) lists what the public API guarantees.

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
```

To exercise D1 and Gemini for real, use the dev harness in `packages/handler/dev/README.md`. To check that the model's answers keep the answer format, run `npm run eval -- --knowledge <knowledge.json> --question "…"` against the real Gemini (the key is read from `packages/handler/dev/.dev.vars`). The release procedure is in [docs/release.md](docs/release.md).

## License

[MIT](LICENSE)
