import { describe, expect, it } from "vitest";
import { classifyRoute } from "../../src/chat/route.js";

describe("classifyRoute", () => {
  // Guarantee: classifyRoute classifies wording about requests and estimates as inquiry.
  it("routes inquiry-shaped messages to inquiry", () => {
    expect(classifyRoute("お仕事の依頼をしたいのですが")).toBe("inquiry");
    expect(classifyRoute("見積もりをお願いできますか")).toBe("inquiry");
  });

  // Guarantee: classifyRoute classifies wording about Works as works.
  it("routes works-shaped messages to works", () => {
    expect(classifyRoute("Worksについて教えてください")).toBe("works");
    expect(classifyRoute("order-system-ragの実績を教えて")).toBe("works");
  });

  // Guarantee: classifyRoute classifies wording that matches none of them as thoughts.
  it("defaults to thoughts", () => {
    expect(classifyRoute("あなたの考え方を教えてください")).toBe("thoughts");
  });

  describe("language: en", () => {
    // Guarantee: classifyRoute classifies English wording into the same three routes even if language is "en".
    it("routes inquiry-shaped messages to inquiry", () => {
      expect(classifyRoute("I'd like to hire you", "en")).toBe("inquiry");
      expect(classifyRoute("Could I get a quote for a project?", "en")).toBe("inquiry");
    });

    // Guarantee: classifyRoute classifies English wording into the same three routes even if language is "en".
    it("routes works-shaped messages to works", () => {
      expect(classifyRoute("Tell me about your works", "en")).toBe("works");
      expect(classifyRoute("Can you show me your portfolio?", "en")).toBe("works");
    });

    // Guarantee: classifyRoute classifies English wording into the same three routes even if language is "en".
    it("defaults to thoughts", () => {
      expect(classifyRoute("What do you think about good design?", "en")).toBe("thoughts");
    });
  });
});
