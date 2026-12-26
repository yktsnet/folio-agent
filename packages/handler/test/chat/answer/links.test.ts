import { describe, expect, it } from "vitest";
import { collectAnswerLinks } from "../../../src/chat/answer/links.js";
import type { KnowledgeDocument } from "../../../src/ingest/types.js";

const DOC: KnowledgeDocument = {
  generatedAt: "2026-01-01T00:00:00.000Z",
  estimatedTokens: 0,
  warnings: [],
  pages: [
    { url: "/about", source: "dist", title: "About", text: "" },
    { url: "https://zenn.dev/foo/articles/bar", source: "zenn", title: "記事のタイトル", text: "" },
  ],
};

describe("collectAnswerLinks", () => {
  // Guarantee: collectAnswerLinks collects the pages in the knowledge that start with http(s):// (outside this site) as links that may remain in answers.
  // Guarantee: collectAnswerLinks adds Contact to the links that may remain in answers if contactUrl is passed.
  // Guarantee: collectAnswerLinks does not include pages within this site in the links that may remain in answers.
  it("lists external pages from the knowledge and the Contact page, leaving this site's pages out", () => {
    expect(collectAnswerLinks(DOC, "https://example.com/contact/")).toEqual([
      { url: "https://zenn.dev/foo/articles/bar", title: "記事のタイトル" },
      { url: "https://example.com/contact/", title: "Contactページ" },
    ]);
  });

  // Guarantee: collectAnswerLinks matches the display name of Contact to the language.
  // Guarantee: collectAnswerLinks does not include Contact if there is no contactUrl.
  it("titles the Contact page in English with language en, and omits it without a contactUrl", () => {
    expect(collectAnswerLinks(DOC, "https://example.com/contact/", "en").at(-1)?.title).toBe("Contact page");
    expect(collectAnswerLinks(DOC)).toHaveLength(1);
  });
});
