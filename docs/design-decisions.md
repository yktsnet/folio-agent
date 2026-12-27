[🇬🇧 English](design-decisions.md) | [🇯🇵 日本語](design-decisions.ja.md)

# Design decisions

folio-agent's design decisions in full. Each one records what was chosen, what was rejected, and at what point to revisit it. For the key points only, see [Design decisions in the README](../README.md#design-decisions).

## Why code checks the model's output and sends it back

LLM output is probabilistic; nothing guarantees it follows the format a prompt asks for. In a reception chat, the problems are broken formatting (stray Markdown symbols) and wrong references (URLs that don't exist, links to the site the visitor is already on), and both directly damage the visitor's trust. So the model is trusted with the prose only, and an answer goes through four stages.

1. **Material**: give the model what it needs to comply. It cannot follow an instruction to use information it never received (such as article titles)
2. **Instruction** (`chat/prompt/`): ask for the format, without assuming it will be followed
3. **Check and send back** (`chat/answer/contract.ts`, the `check_answer` node in the graph): after generation, code checks the answer against the format agreed between handler and widget. On a violation, the model is told what is wrong and where, and regenerates once (`chat/prompt/correction.ts`). The model does the fixing, so it can keep the meaning intact. If the regenerated answer still violates, it is reduced to plain text as a last resort (`chat/answer/fallback.ts`)
4. **Render** (widget): renders on the assumption that only that format arrives. No HTML is parsed

The answer format is plain text, with paragraphs separated by blank lines. The only markup is a link, `[text to show](URL)`, which may point only to `answerLinks` (pages outside this site that are in the knowledge, plus Contact). Since the visitor is already on this site, answers name its pages instead of linking to them, and the material given to the model has no URLs for them either.

We deliberately don't repair broken output by rewriting it in code. There are endless ways to break the format, every rewrite rule opens a new gap, and code that rewrites without understanding the text cannot produce natural wording. Instead, violations are recorded in `answer_violations` (without the visitor's input), and only common mistakes get handled in the prompt or in deterministic code. Regeneration spends free-tier quota, so it happens once at most.

The check lives in the handler rather than the widget because only the handler knows which references are allowed. It is a graph node so that the regeneration loop and the last resort keep the same structure as rules are added. The author's [order-system-rag](https://github.com/yktsnet/order-system-rag) applies the same idea by checking model-generated SQL deterministically before running it: code always stands behind the model.

## Why CAG

When the knowledge fits comfortably in an LLM's context, adding a search layer is overkill. Without a vector DB or embedding pipeline, fewer parts can break and users have less to set up. There is a boundary: once growing knowledge degrades context, cost, and answer quality, it is time to switch to RAG. This repo's point is to choose the near side while knowing where that boundary is. The author's [order-system-migration](https://github.com/yktsnet/order-system-migration) (Text-to-SQL) and [order-system-rag](https://github.com/yktsnet/order-system-rag) (RAG) chose tools by "the nature of the question"; this repo demonstrates a third criterion, "the scale of the knowledge".

## Why a standalone OSS package with dogfooding

folio-agent is developed as an npm package separate from the site and verified by integrating it into a real site. Because knowledge is ingested at build time, the bot follows the site automatically, with no manual syncing. A template repo was rejected (later improvements never reach a fork, so it would not grow as OSS). v1 supports only "static sites that build to dist + Cloudflare Workers"; we pay the cost of generalizing (a bloated config surface, multi-framework support) once users appear.

## Why Cloudflare Workers + LangGraph.js

The target users mostly work with Astro/Next on Cloudflare/Vercel. For them, a TypeScript package that needs only `npm install` + `wrangler deploy` is the easiest to adopt. Python on a separate host would require them to run a persistent server. We use LangGraph instead of plain function calls because it expresses the guard → route → generate → check → (regenerate) → log graph, with its branches and loop, declaratively. Only the StateGraph core is used, to keep the bundle small.

## Why the Gemini free tier is the default

It keeps an always-on public bot at zero cost. Which engine generates the answer doesn't change the point of the project (CAG as a way of designing knowledge). The free tier may use input for training. That is acceptable because the knowledge is public information only, and the disclosure page tells visitors that the same premise applies to their input. On days the free tier runs out, the bot doesn't go silent: it replies "reception is closed for today + go to Contact".

The default model is chosen by free-tier quota. All visitors to a public reception bot share one daily quota, and a regeneration calls the model twice for one question. Newer Flash models (such as `gemini-3.8-flash`) allow only 20 free requests a day, which is not enough, so the default is `gemini-3.5-flash-lite`, the newest Flash-Lite with 500 a day. In evaluation against the real model (`npm run eval`) it kept the answer format better than `gemini-3.1-flash-lite`, and answered faster.

## Why knowledge is selected by "dist traversal + URL globs"

Ingest reads files (no crawling, and it runs alongside the build) and selects them by URL (users only need to know their own site's URL structure). We avoided runtime crawling and a single hand-written JSON knowledge file because with both, catching sync gaps depends on people. You put supplementary knowledge explicitly in a `knowledge/` directory that mirrors URL paths, so "only what you put in gets in" still holds.

## Why v1 ships knowledge in the same deployment

We treat knowledge as public once it is in an LLM's context, and on that principle the design removes any gap between where knowledge is generated and where it is consumed. One deployment keeps knowledge and site atomically in sync, with no extra tokens or KV. Generation and delivery remain separate stages, so delivery for sites outside Cloudflare (publishing knowledge as a static asset that a separate Worker fetches) can be added later.

## Why log to D1 without a consent button

Logs directly help improve quality (question patterns, Contact conversion). With the free tier, one table for conversation logs, and one row written per conversation, the operating cost is close to zero. IP + input can count as personally referable information, so a line below the chat input plus a link to a details page tells visitors. Requiring explicit consent is excessive by the standard of common chat widgets and would hurt the experience, so there is none.

## Why rate limiting counts D1 log rows

A `COUNT` on `chat_logs` serves as the counter, so there is no second mechanism. The Workers Rate Limiting binding is poor at expressing long-window caps, and Durable Objects are overkill at this scale. Limits are not advertised up front, but when one is hit the reply states the actual limit reached ("up to N per X minutes/hours") so the visitor understands why, then points to Contact instead of ending on a curt canned message. NAT or mobile carriers can put several people behind one IP; to cope with that, the numbers can be adjusted right away in config.

## Why the widget is hand-written

Off-the-shelf chat widgets are heavy, and it is hard to make them "assert nothing until clicked" (no auto-popup, no first-message bubble, no network before the first click). Theming uses CSS custom properties, a standard mechanism inherited from the host even through Shadow DOM: the integrating site adds a few lines of global CSS, and defaults apply if nothing is set. Answers are plain text only; for short reception answers, a Markdown renderer isn't worth its weight or the XSS surface to manage. The one exception is links as `[text to show](URL)`, which the widget builds from text nodes and `<a>` elements (no HTML is parsed).

## Why routing is deterministic keyword branching

A misrouted message costs little (the knowledge prompt is shared by all routes; only tone and behavior instructions differ), so this branch isn't worth an extra LLM call (latency, cost, another failure point). Because routing is deterministic, the tests are literally the keyword-to-route table. If signs of misrouting increase, we'll consider switching to LLM classification.

## Why npm workspaces

With only two packages and light dependencies, pnpm's advantages (disk efficiency, strict resolution) do not pay off, and a setup that needs only Node puts fewer constraints on contributors. We avoided a corepack-based workflow because it requires a more privileged environment. Reconsider if the package count grows and causes real friction.
