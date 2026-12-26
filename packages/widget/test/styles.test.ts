import { describe, expect, it } from "vitest";
import { WIDGET_STYLES } from "../src/styles.js";

const TOKENS = [
  "--folio-agent-surface",
  "--folio-agent-text",
  "--folio-agent-muted",
  "--folio-agent-accent",
  "--folio-agent-accent-contrast",
  "--folio-agent-font",
];

function block(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return WIDGET_STYLES.match(new RegExp(`(?:^|\\n)\\s*${escaped}\\s*{[^}]*}`))?.[0] ?? "";
}

describe("WIDGET_STYLES", () => {
  // Guarantee: WIDGET_STYLES references the theme tokens (--folio-agent-surface, text, muted, accent, accent-contrast, font) with var() and a fallback value.
  it.each(TOKENS)("references %s via var() with a fallback", (token) => {
    const pattern = new RegExp(`var\\(${token},\\s*[^)]+\\)`);
    expect(WIDGET_STYLES).toMatch(pattern);
  });

  // Guarantee: WIDGET_STYLES references the theme tokens (--folio-agent-surface, text, muted, accent, accent-contrast, font) with var() and a fallback value.
  it("no longer hardcodes the themed colors without a var() fallback", () => {
    expect(WIDGET_STYLES).not.toContain("background: #1f2937;");
    expect(WIDGET_STYLES).not.toContain("color: #fff;");
    expect(WIDGET_STYLES).not.toContain("background: #fff;");
    expect(WIDGET_STYLES).not.toContain("color: #111827;");
    expect(WIDGET_STYLES).not.toContain("background: #f3f4f6;");
    expect(WIDGET_STYLES).not.toContain("color: #6b7280;");
    expect(WIDGET_STYLES).not.toContain("font-family: system-ui, sans-serif;");
  });

  // Guarantee: WIDGET_STYLES preserves line breaks in messages.
  it("preserves newlines in message bubbles", () => {
    expect(WIDGET_STYLES).toMatch(/\.message,\s*\.greeting\s*{[^}]*white-space:\s*pre-wrap;/);
  });

  // Guarantee: WIDGET_STYLES makes :host inherit the host's color and color-scheme.
  it("makes :host adopt the host's color and color-scheme so system colors adapt", () => {
    expect(WIDGET_STYLES).toMatch(/:host\s*{[^}]*color:\s*inherit;/);
    expect(WIDGET_STYLES).toMatch(/:host\s*{[^}]*color-scheme:\s*inherit;/);
  });

  // Guarantee: WIDGET_STYLES takes the default values of surface and text from CSS system colors (Canvas, CanvasText).
  // Guarantee: WIDGET_STYLES takes the default value of accent from text, and the default value of accent-contrast from surface.
  it("derives surface and text defaults from CSS system colors, and accent from text", () => {
    expect(WIDGET_STYLES).toContain("var(--folio-agent-surface, Canvas)");
    expect(WIDGET_STYLES).toContain("var(--folio-agent-text, CanvasText)");
    expect(WIDGET_STYLES).toContain("var(--folio-agent-accent, var(--_text))");
    expect(WIDGET_STYLES).toContain("var(--folio-agent-accent-contrast, var(--_surface))");
  });

  // Guarantee: WIDGET_STYLES builds the background and border of the user's message bubble from a color-mix of accent and surface.
  // Guarantee: WIDGET_STYLES does not apply a fill to AI answers.
  // Guarantee: WIDGET_STYLES uses muted for the supplementary text of the disclosure text and the second line of the header, and does not use it for message bubbles.
  it("derives the user bubble from accent and surface via color-mix, and gives assistant text no fill", () => {
    const userBlock = block(".message.user");
    expect(userBlock).toContain("color-mix(in srgb, var(--_accent) 14%, var(--_surface))");
    expect(userBlock).toContain("color-mix(in srgb, var(--_accent) 28%, var(--_surface))");
    expect(userBlock).not.toContain("--_muted");

    const assistantBlock = block(".message.assistant,");
    expect(assistantBlock).not.toContain("background");
  });

  // Guarantee: WIDGET_STYLES uses muted for the supplementary text of the disclosure text and the second line of the header, and does not use it for message bubbles.
  it("keeps muted scoped to supplementary text only, not bubble backgrounds", () => {
    expect(block(".disclosure")).toContain("var(--_muted)");
    expect(block(".subheading")).toContain("var(--_muted)");
  });

  // Guarantee: WIDGET_STYLES builds the background color of text selection and the color of the input caret from accent, not from the browser default.
  it("derives the text selection color and the caret color from accent instead of the browser default", () => {
    expect(block("::selection")).toContain("color-mix(in srgb, var(--_accent) 32%, transparent)");
    expect(WIDGET_STYLES).toMatch(/textarea\s*{[^}]*caret-color:\s*var\(--_accent\);/);
  });

  // Guarantee: WIDGET_STYLES sets the text size of the input field to 16px (so iOS Safari does not zoom on focus).
  it("keeps the input at 16px so iOS Safari does not zoom on focus", () => {
    expect(WIDGET_STYLES).toMatch(/textarea\s*{[^}]*font-size:\s*16px;/);
  });

  // Guarantee: WIDGET_STYLES opens full screen at a width of 640px or less.
  // Guarantee: WIDGET_STYLES makes the height and top edge follow the CSS variables --vv-height and --vv-top (where the visual viewport values are fed in) at a width of 640px or less.
  it("goes full screen on narrow viewports, sized from the visual viewport", () => {
    const mobile = WIDGET_STYLES.match(/@media \(max-width: 640px\)\s*{[\s\S]*?\n  }\n/)?.[0] ?? "";
    expect(mobile).toContain("height: var(--vv-height, 100dvh);");
    expect(mobile).toContain("top: var(--vv-top, 0px);");
    expect(mobile).toContain("width: 100%;");
  });
});
