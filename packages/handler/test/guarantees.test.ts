import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const script = join(import.meta.dirname, "../../../.claude/scripts/guarantees.py");

describe("guarantee list", () => {
  it("docs/guarantees.md matches the Guarantee comments", () => {
    const done = spawnSync("python3", [script, "list", "--check"], { cwd: import.meta.dirname, encoding: "utf8" });
    expect(done.status, done.stderr).toBe(0);
  });
});
