import { describe, expect, it } from "vitest";
import { checkRateLimit } from "../../src/chat/rate-limit.js";
import { logChat } from "../../src/chat/log.js";
import { DEFAULT_RATE_LIMIT_CONFIG } from "../../src/chat/types.js";
import { createFakeD1 } from "./fake-d1.js";

const CONFIG = { shortWindowMinutes: 10, shortWindowMax: 6, longWindowHours: 12, longWindowMax: 12 };

describe("DEFAULT_RATE_LIMIT_CONFIG", () => {
  // Guarantee: The value of DEFAULT_RATE_LIMIT_CONFIG is { shortWindowMinutes: 10, shortWindowMax: 6, longWindowHours: 12, longWindowMax: 12 }.
  it("has the current declared rate limit values", () => {
    expect(DEFAULT_RATE_LIMIT_CONFIG).toEqual({
      shortWindowMinutes: 10,
      shortWindowMax: 6,
      longWindowHours: 12,
      longWindowMax: 12,
    });
  });
});

describe("checkRateLimit", () => {
  // Guarantee: checkRateLimit allows a request that is within both the short-term and long-term limits.
  it("allows requests under both limits", async () => {
    const db = createFakeD1();
    const now = new Date("2026-07-05T12:00:00.000Z");

    const result = await checkRateLimit(db, "1.2.3.4", now, CONFIG);

    expect(result).toEqual({ allowed: true });
  });

  // Guarantee: checkRateLimit rejects with short_window as the reason once the short-term upper limit is reached.
  it("blocks once the short window max is reached", async () => {
    const db = createFakeD1();
    const now = new Date("2026-07-05T12:00:00.000Z");

    for (let i = 0; i < 6; i++) {
      await logChat(
        db,
        { ip: "1.2.3.4", route: "thoughts", message: "hi", response: "hello", overLimit: false },
        now,
      );
    }

    const result = await checkRateLimit(db, "1.2.3.4", now, CONFIG);

    expect(result).toEqual({ allowed: false, reason: "short_window" });
  });

  // Guarantee: checkRateLimit rejects with long_window as the reason once the long-term upper limit is reached, even outside the short-term window.
  it("blocks once the long window max is reached even if outside the short window", async () => {
    const db = createFakeD1();
    const now = new Date("2026-07-05T12:00:00.000Z");
    const oneHourAgo = new Date(now.getTime() - 60 * 60_000);

    for (let i = 0; i < 12; i++) {
      await logChat(
        db,
        { ip: "1.2.3.4", route: "thoughts", message: "hi", response: "hello", overLimit: false },
        oneHourAgo,
      );
    }

    const result = await checkRateLimit(db, "1.2.3.4", now, CONFIG);

    expect(result).toEqual({ allowed: false, reason: "long_window" });
  });

  // Guarantee: checkRateLimit does not count requests recorded as exceeding the rate limit.
  it("does not count logged rate-limited attempts towards the limit", async () => {
    const db = createFakeD1();
    const now = new Date("2026-07-05T12:00:00.000Z");

    await logChat(
      db,
      { ip: "1.2.3.4", route: "rate_limited", message: "hi", response: "over limit", overLimit: true },
      now,
    );

    const result = await checkRateLimit(db, "1.2.3.4", now, CONFIG);

    expect(result).toEqual({ allowed: true });
  });

  // Guarantee: checkRateLimit counts separately for each IP.
  it("tracks each IP independently", async () => {
    const db = createFakeD1();
    const now = new Date("2026-07-05T12:00:00.000Z");

    for (let i = 0; i < 6; i++) {
      await logChat(
        db,
        { ip: "1.2.3.4", route: "thoughts", message: "hi", response: "hello", overLimit: false },
        now,
      );
    }

    const result = await checkRateLimit(db, "5.6.7.8", now, CONFIG);

    expect(result).toEqual({ allowed: true });
  });
});
