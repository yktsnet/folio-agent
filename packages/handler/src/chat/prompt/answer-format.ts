import type { Language } from "../types.js";

// The answer format (contract between handler and widget). This side asks by instruction; answer/contract.ts and check_answer enforce it.
export const ANSWER_FORMAT: Record<Language, string> = {
  ja:
    "Markdown記法（`**`・`#`・`-`のリストなど）は使わず、プレーンテキストで答えてください。" +
    "回答が長くなる場合は、2〜4文ごとに空行を挟んで段落を分けてください。\n\n" +
    "リンクを示すときだけは [表示する文字](URL) の形で書いてください。URLをそのまま書かず、" +
    "記事ならそのタイトル、Contactページなら「Contactページ」を表示する文字にします。" +
    "訪問者はいまこのサイトを見ているので、知識で「（このサイトのページ）」と付いたページはリンクにせず、「Aboutページ」のようにページ名で案内してください。" +
    "リンクにしてよいのは、Contactページと、知識に「URL: https://…」として書かれたこのサイトの外のページだけです。",
  en:
    "Do not use Markdown formatting (such as `**`, `#`, or `-` lists) — answer in plain text. " +
    "If the answer runs long, insert a blank line every 2-4 sentences to break it into paragraphs.\n\n" +
    "The one exception is links: write them as [text to show](URL). Never show a bare URL; " +
    'use the article title for an article, and "Contact page" for the Contact page. ' +
    "The visitor is already on this site, so refer to pages marked \"(a page on this site)\" in the knowledge by name (e.g. \"the About page\") instead of linking them. " +
    'Only link the Contact page and pages outside this site that appear in the knowledge as "URL: https://…".',
};

// Contact can be suggested on any route. Without the URL the LLM invents one such as /contact,
// so pass a ready-made example of how to write it
export function buildContactLinkExample(language: Language, contactUrl: string): string {
  return language === "en"
    ? `When pointing to the Contact page, write it exactly like this: [Contact page](${contactUrl})`
    : `Contactページを案内するときは、次の書き方をそのまま使ってください: [Contactページ](${contactUrl})`;
}
