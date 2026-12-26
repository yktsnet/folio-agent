import { BARE_URL, findAllowedLink, LINK_SYNTAX, tidyAnswer } from "./contract.js";
import type { AnswerLink } from "./links.js";

const TRAILING_PUNCTUATION = /[.,;:!?)\]]+$/;
const PLACEHOLDER = /\u0000(\d+)\u0000/g;

function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/\*\*|__|`/g, "");
}

/**
 * The last resort when the model still breaks the answer format after being asked to correct it.
 * Keeps only allowed links, reduces every other link to its text, drops bare URLs and Markdown
 * markers. It never asks the model again, so its output always complies.
 */
export function toPlainAnswer(answer: string, links: AnswerLink[] = []): string {
  const kept: string[] = [];
  const keep = (label: string, url: string): string => {
    kept.push(`[${stripInlineMarkdown(label)}](${url})`);
    return `\u0000${kept.length - 1}\u0000`;
  };

  // Catch every link syntax whatever the target. Anything not allowed (relative paths, mailto:, etc.) becomes text only
  let text = answer.replace(LINK_SYNTAX, (_, label: string, url: string) => {
    const link = findAllowedLink(url.trim(), links);
    return link ? keep(label, link.url) : label;
  });

  // For bare URLs, turn only allowed ones into title links and remove the rest
  text = text.replace(BARE_URL, (match: string) => {
    const url = match.replace(TRAILING_PUNCTUATION, "");
    const rest = match.slice(url.length);
    const link = findAllowedLink(url, links);
    return link ? keep(link.title, link.url) + rest : rest;
  });

  // Drop empty parentheses left by removed URLs first. Doing it later surfaces heading or list marks after them at line start
  text = stripInlineMarkdown(text.replace(/（\s*）|\(\s*\)/g, ""))
    .replace(/^[ \t]*(?:#{1,6}[ \t]+)+/gm, "")
    .replace(/^[ \t]*(?:[-*][ \t]+)+/gm, "・")
    // Any "](" left here is a fragment such as unclosed link syntax. If kept, it joins the restored links
    // and forms a link that is not allowed
    .replace(/\]\(/g, "] (")
    .replace(PLACEHOLDER, (_, index: string) => kept[Number(index)]);

  return tidyAnswer(text);
}
