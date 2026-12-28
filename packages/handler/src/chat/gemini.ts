import { GoogleGenAI } from "@google/genai";
import { buildSystemPrompt } from "./prompt/index.js";
import type { ChatRoute, Language } from "./types.js";
import { DEFAULT_LANGUAGE } from "./types.js";

export interface GeminiGeneratorConfig {
  apiKey: string;
  knowledge: string;
  model?: string;
  contactUrl?: string;
  /** Overrides the language the chat graph passes. Usually set only on `createChatHandler`. */
  language?: Language;
}

/** Passed when check_answer found the previous answer breaking the answer format. */
export interface AnswerCorrection {
  previousAnswer: string;
  /** What to fix, written for the model (see prompt/correction.ts). */
  request: string;
}

export type GenerateAnswerFn = (
  input: string,
  route: ChatRoute,
  correction?: AnswerCorrection,
  language?: Language,
) => Promise<string>;

export function createGeminiGenerator(config: GeminiGeneratorConfig): GenerateAnswerFn {
  const client = new GoogleGenAI({ apiKey: config.apiKey });
  const model = config.model ?? "gemini-3.5-flash-lite";

  return async (input, route, correction, graphLanguage) => {
    if (route === "rate_limited") {
      throw new Error("generateAnswer should not be called for a rate-limited route");
    }

    // config.language wins so that sites that set it only here keep their answer language: the graph always passes one, "ja" by default
    const language = config.language ?? graphLanguage ?? DEFAULT_LANGUAGE;
    const response = await client.models.generateContent({
      model,
      // On a rewrite, pass the question, previous answer and feedback as a conversation so the model knows it is re-answering
      contents: correction
        ? [
            { role: "user", parts: [{ text: input }] },
            { role: "model", parts: [{ text: correction.previousAnswer }] },
            { role: "user", parts: [{ text: correction.request }] },
          ]
        : input,
      config: { systemInstruction: buildSystemPrompt(config.knowledge, route, config.contactUrl, language) },
    });

    return response.text ?? "";
  };
}
