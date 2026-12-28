import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildChatGraph } from "../../src/chat/graph.js";
import { buildSystemPrompt } from "../../src/chat/prompt/index.js";
import type { Language } from "../../src/chat/types.js";
import { DEFAULT_RATE_LIMIT_CONFIG } from "../../src/chat/types.js";

const generateContent = vi.fn();
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

const { createGeminiGenerator } = await import("../../src/chat/gemini.js");

beforeEach(() => {
  generateContent.mockReset().mockResolvedValue({ text: "answer" });
});

describe("createGeminiGenerator", () => {
  // Guarantee: The generation function from createGeminiGenerator sends only the visitor's input the first time.
  it("sends the visitor's message alone on the first attempt", async () => {
    const generate = createGeminiGenerator({ apiKey: "k", knowledge: "K" });
    await generate("質問", "works");
    expect(generateContent.mock.calls[0][0].contents).toBe("質問");
  });

  // Guarantee: The generation function from createGeminiGenerator sends the original question, the previous answer, and the correction as a conversation when regenerating.
  it("sends the question, the previous answer and the correction request as a conversation when correcting", async () => {
    const generate = createGeminiGenerator({ apiKey: "k", knowledge: "K" });
    await generate("質問", "works", { previousAnswer: "[Works](/)", request: "直してください" });
    expect(generateContent.mock.calls[0][0].contents).toEqual([
      { role: "user", parts: [{ text: "質問" }] },
      { role: "model", parts: [{ text: "[Works](/)" }] },
      { role: "user", parts: [{ text: "直してください" }] },
    ]);
  });

  describe("answer language", () => {
    async function systemPromptThroughGraph(graphLanguage?: Language, generatorLanguage?: Language) {
      const graph = buildChatGraph({
        checkRateLimit: async () => ({ allowed: true }),
        generateAnswer: createGeminiGenerator({ apiKey: "k", knowledge: "K", language: generatorLanguage }),
        logChat: async () => {},
        rateLimitConfig: DEFAULT_RATE_LIMIT_CONFIG,
        language: graphLanguage,
      });
      await graph.invoke({ input: "hello", ip: "1.2.3.4" });
      return generateContent.mock.calls[0][0].config.systemInstruction;
    }

    // Guarantee: If language is "en", the graph from buildChatGraph has the answer generated in English.
    it("generates with the English system prompt when only the graph is set to en", async () => {
      expect(await systemPromptThroughGraph("en")).toBe(buildSystemPrompt("K", "thoughts", undefined, "en"));
    });

    it.each([
      { graph: undefined, generator: "en", expected: "en" },
      { graph: "en", generator: "ja", expected: "ja" },
      { graph: "en", generator: "en", expected: "en" },
      { graph: undefined, generator: undefined, expected: "ja" },
    ] as const)("uses $expected with graph: $graph, generator: $generator", async ({ graph, generator, expected }) => {
      expect(await systemPromptThroughGraph(graph, generator)).toBe(buildSystemPrompt("K", "thoughts", undefined, expected));
    });

    it("defaults to Japanese when called directly without a language", async () => {
      await createGeminiGenerator({ apiKey: "k", knowledge: "K" })("質問", "works");
      expect(generateContent.mock.calls[0][0].config.systemInstruction).toBe(buildSystemPrompt("K", "works", undefined, "ja"));
    });
  });
});
