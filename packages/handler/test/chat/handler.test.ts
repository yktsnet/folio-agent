import { describe, expect, it, vi } from "vitest";
import { createChatHandler } from "../../src/chat/handler.js";
import { createFakeD1 } from "./fake-d1.js";
import type { AnswerViolationRow } from "./fake-d1.js";

function request(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("https://example.com/api/chat", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

describe("createChatHandler", () => {
  // Guarantee: The handler from createChatHandler returns 200 and {answer, route} for a valid message.
  it("returns a generated answer for a valid message", async () => {
    const handle = createChatHandler({
      db: createFakeD1(),
      generateAnswer: vi.fn().mockResolvedValue("hello there"),
    });

    const response = await handle(request({ message: "Worksについて教えて" }, { "CF-Connecting-IP": "1.2.3.4" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ answer: "hello there", route: "works" });
  });

  // Guarantee: The handler from createChatHandler records answers that violate the answer format in answer_violations in D1.
  // Guarantee: The handler from createChatHandler does not record visitor input in answer_violations.
  it("records answers that broke the answer format in answer_violations, without the visitor's message", async () => {
    const db = createFakeD1() as ReturnType<typeof createFakeD1> & { answerViolations: AnswerViolationRow[] };
    const handle = createChatHandler({
      db,
      generateAnswer: vi.fn().mockResolvedValueOnce("詳細は [Works](/) です").mockResolvedValueOnce("詳細は Works ページです"),
    });

    const response = await handle(request({ message: "秘密の質問です、Worksについて" }, { "CF-Connecting-IP": "1.2.3.4" }));

    expect(await response.json()).toEqual({ answer: "詳細は Works ページです", route: "works" });
    expect(db.answerViolations).toHaveLength(1);
    expect(db.answerViolations[0]).toMatchObject({
      route: "works",
      attempt: 1,
      kinds: '["disallowed_link"]',
      answer: "詳細は [Works](/) です",
    });
    expect(JSON.stringify(db.answerViolations)).not.toContain("秘密の質問");
  });

  // Guarantee: The handler from createChatHandler returns 400 for a message that is only whitespace.
  it("rejects an empty message with 400", async () => {
    const handle = createChatHandler({ db: createFakeD1(), generateAnswer: vi.fn() });

    const response = await handle(request({ message: "   " }));

    expect(response.status).toBe(400);
  });

  // Guarantee: The handler from createChatHandler returns 400 for a body that is not JSON.
  it("rejects a non-JSON body with 400", async () => {
    const handle = createChatHandler({ db: createFakeD1(), generateAnswer: vi.fn() });

    const response = await handle(
      new Request("https://example.com/api/chat", { method: "POST", body: "not json" }),
    );

    expect(response.status).toBe(400);
  });

  // Guarantee: The handler from createChatHandler returns 400 for a message longer than 1000 characters.
  it("rejects a message over 1000 characters with 400", async () => {
    const handle = createChatHandler({ db: createFakeD1(), generateAnswer: vi.fn() });

    const response = await handle(request({ message: "a".repeat(1001) }));

    expect(response.status).toBe(400);
  });

  // Guarantee: The handler from createChatHandler answers without throwing an exception even if there is no CF-Connecting-IP header.
  it("treats a request without CF-Connecting-IP as ip \"unknown\" without throwing", async () => {
    const handle = createChatHandler({
      db: createFakeD1(),
      generateAnswer: vi.fn().mockResolvedValue("hello there"),
    });

    const response = await handle(request({ message: "Worksについて教えて" }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ answer: "hello there", route: "works" });
  });

  // Guarantee: createChatHandler treats the IP of a request without the CF-Connecting-IP header as "unknown".
  it("counts a request without CF-Connecting-IP under the ip \"unknown\"", async () => {
    const handle = createChatHandler({
      db: createFakeD1(),
      generateAnswer: vi.fn().mockResolvedValue("ok"),
      rateLimitConfig: { shortWindowMinutes: 10, shortWindowMax: 1, longWindowHours: 12, longWindowMax: 10 },
    });

    await handle(request({ message: "hi" }));
    const second = await handle(request({ message: "hi again" }, { "CF-Connecting-IP": "unknown" }));

    expect(((await second.json()) as { route: string }).route).toBe("rate_limited");
  });

  // Guarantee: The handler from createChatHandler rate-limits consecutive requests from the same IP, and returns route: "rate_limited" while keeping 200 when the limit is exceeded.
  it("enforces the rate limit across requests from the same IP", async () => {
    const db = createFakeD1();
    const handle = createChatHandler({
      db,
      generateAnswer: vi.fn().mockResolvedValue("ok"),
      rateLimitConfig: { shortWindowMinutes: 10, shortWindowMax: 1, longWindowHours: 12, longWindowMax: 10 },
    });

    const first = await handle(request({ message: "hi" }, { "CF-Connecting-IP": "9.9.9.9" }));
    const second = await handle(request({ message: "hi again" }, { "CF-Connecting-IP": "9.9.9.9" }));

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    const secondBody = (await second.json()) as { route: string; answer: string };
    expect(secondBody.route).toBe("rate_limited");
    expect(secondBody.answer).toMatch(/上限/);
  });
});
