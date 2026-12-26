import { describe, expect, it } from "vitest";
import { buildSystemPrompt } from "../../../src/chat/prompt/index.js";
import type { ChatRoute } from "../../../src/chat/types.js";

const ROUTES: Exclude<ChatRoute, "rate_limited">[] = ["thoughts", "works", "inquiry"];

describe("buildSystemPrompt", () => {
  // Guarantee: The prompt from buildSystemPrompt includes, for every route (thoughts, works, inquiry), the no-fabrication principle of not guessing or inventing and of saying that the site does not mention it.
  it.each(ROUTES)("includes the no-fabrication principle for %s", (route) => {
    const prompt = buildSystemPrompt("knowledge body", route);
    expect(prompt).toContain("推測・創作せず");
    expect(prompt).toContain("サイトに記載がない");
  });

  // Guarantee: The prompt from buildSystemPrompt includes, for every route, an instruction to write in plain text without using Markdown.
  it.each(ROUTES)("includes the plain-text output instruction for %s", (route) => {
    const prompt = buildSystemPrompt("knowledge body", route);
    expect(prompt).toContain("Markdown記法");
    expect(prompt).toContain("プレーンテキスト");
  });

  // Guarantee: The prompt from buildSystemPrompt includes, for every route, a paragraphing instruction to insert a blank line every 2 to 4 sentences.
  it.each(ROUTES)("includes the paragraph-break instruction for %s", (route) => {
    const prompt = buildSystemPrompt("knowledge body", route);
    expect(prompt).toContain("2〜4文ごとに空行");
  });

  // Guarantee: The prompt from buildSystemPrompt includes, for every route, an instruction to write links as [表示する文字](URL).
  // Guarantee: The prompt from buildSystemPrompt includes, for every route, an instruction to point to pages of this site by name instead of linking them.
  it.each(ROUTES)("asks for [text](URL) links and names this site's pages instead of linking them, for %s", (route) => {
    const prompt = buildSystemPrompt("knowledge body", route);
    expect(prompt).toContain("[表示する文字](URL) の形");
    expect(prompt).toContain("（このサイトのページ）」と付いたページはリンクにせず");
  });

  // Guarantee: The prompt from buildSystemPrompt embeds, for every route, the knowledge string that was passed.
  it.each(ROUTES)("embeds the knowledge for %s", (route) => {
    const prompt = buildSystemPrompt("knowledge body", route);
    expect(prompt).toContain("knowledge body");
  });

  // Guarantee: buildSystemPrompt gives different instructions for each route.
  it("switches route-specific instructions per route", () => {
    const thoughts = buildSystemPrompt("knowledge body", "thoughts");
    const works = buildSystemPrompt("knowledge body", "works");
    const inquiry = buildSystemPrompt("knowledge body", "inquiry");

    expect(thoughts).toContain("考え方");
    expect(works).toContain("Works");
    expect(works).toContain("Zenn");
    expect(inquiry).toContain("Contact");

    expect(thoughts).not.toContain("Zenn");
    expect(works).not.toBe(inquiry);
  });

  // Guarantee: buildSystemPrompt embeds the URL of contactUrl in the inquiry instruction if it is passed.
  it("embeds contactUrl into the inquiry instruction when provided", () => {
    const inquiry = buildSystemPrompt("knowledge body", "inquiry", "https://example.com/contact");
    expect(inquiry).toContain("https://example.com/contact");
  });

  // Guarantee: The inquiry instruction from buildSystemPrompt uses the default contact guidance if there is no contactUrl.
  it("keeps the existing inquiry wording when contactUrl is not provided", () => {
    const inquiry = buildSystemPrompt("knowledge body", "inquiry");
    expect(inquiry).toContain("Contactページへの問い合わせを案内してください。");
  });

  // Guarantee: If contactUrl is passed, the prompt from buildSystemPrompt includes, for every route, a sample of how to write the link to Contact ([Contactページ](URL)).
  // Guarantee: The prompt from buildSystemPrompt does not include the sample link to Contact if there is no contactUrl.
  it.each(ROUTES)("gives the Contact link as an example to copy on every route when contactUrl is provided, for %s", (route) => {
    const prompt = buildSystemPrompt("knowledge body", route, "https://example.com/contact");
    expect(prompt).toContain("次の書き方をそのまま使ってください: [Contactページ](https://example.com/contact)");
    expect(buildSystemPrompt("knowledge body", route)).not.toContain("[Contactページ](");
  });

  describe("language: en", () => {
    // Guarantee: If language is "en", the prompt from buildSystemPrompt includes the no-fabrication principle in English for every route.
    it.each(ROUTES)("includes the no-fabrication principle in English for %s", (route) => {
      const prompt = buildSystemPrompt("knowledge body", route, undefined, "en");
      expect(prompt).toContain("Do not guess or invent");
      expect(prompt).toContain("doesn't cover that point");
    });

    // Guarantee: If language is "en", the prompt from buildSystemPrompt includes the instruction to write in plain text in English for every route.
    it.each(ROUTES)("includes the plain-text output instruction in English for %s", (route) => {
      const prompt = buildSystemPrompt("knowledge body", route, undefined, "en");
      expect(prompt).toContain("Markdown formatting");
      expect(prompt).toContain("plain text");
    });

    // Guarantee: If language is "en", the prompt from buildSystemPrompt includes in English, for every route, how to write links and the instruction to point to pages of this site by name.
    it.each(ROUTES)("asks for [text](URL) links in English for %s", (route) => {
      const prompt = buildSystemPrompt("knowledge body", route, undefined, "en");
      expect(prompt).toContain("write them as [text to show](URL)");
      expect(prompt).toContain('pages marked "(a page on this site)" in the knowledge by name');
    });

    // Guarantee: If language is "en", buildSystemPrompt gives the per-route instructions in English.
    it("switches route-specific instructions per route in English", () => {
      const thoughts = buildSystemPrompt("knowledge body", "thoughts", undefined, "en");
      const works = buildSystemPrompt("knowledge body", "works", undefined, "en");
      const inquiry = buildSystemPrompt("knowledge body", "inquiry", undefined, "en");

      expect(thoughts).toContain("thinking");
      expect(works).toContain("Works");
      expect(works).toContain("Zenn");
      expect(inquiry).toContain("Contact page");
      expect(works).not.toBe(inquiry);
    });

    // Guarantee: If language is "en", buildSystemPrompt embeds contactUrl in the inquiry instruction together with guidance in English.
    it("embeds contactUrl into the English inquiry instruction when provided", () => {
      const inquiry = buildSystemPrompt("knowledge body", "inquiry", "https://example.com/contact", "en");
      expect(inquiry).toContain("https://example.com/contact");
      expect(inquiry).toContain("Contact page");
    });

    // Guarantee: If language is "en", the prompt from buildSystemPrompt includes the sample link to Contact ([Contact page](URL)) in English.
    it("gives the Contact link example in English", () => {
      const prompt = buildSystemPrompt("knowledge body", "thoughts", "https://example.com/contact", "en");
      expect(prompt).toContain("write it exactly like this: [Contact page](https://example.com/contact)");
    });

    // Guarantee: If language is "en", the prompt from buildSystemPrompt includes the paragraphing instruction in English for every route.
    it.each(ROUTES)("includes the paragraph-break instruction in English for %s", (route) => {
      const prompt = buildSystemPrompt("knowledge body", route, undefined, "en");
      expect(prompt).toContain("insert a blank line every 2-4 sentences to break it into paragraphs");
    });

    // Guarantee: If language is "en", the inquiry instruction from buildSystemPrompt includes the contact guidance in English if there is no contactUrl.
    it("guides to the Contact page in English when contactUrl is not provided", () => {
      const inquiry = buildSystemPrompt("knowledge body", "inquiry", undefined, "en");
      expect(inquiry).toContain("guide them to contact via the Contact page.");
    });

    // Guarantee: If language is "en", buildSystemPrompt does not mix Japanese wording into the prompt.
    it("does not leak Japanese wording into English prompts", () => {
      const prompt = buildSystemPrompt("knowledge body", "inquiry", undefined, "en");
      expect(prompt).not.toContain("知識");
      expect(prompt).not.toContain("訪問者");
    });
  });
});
