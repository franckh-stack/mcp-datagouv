/**
 * Tests — Rate Limiter
 */

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { RateLimiter, resetRateLimiters } from "../rate-limiter.js";

describe("RateLimiter", () => {
  beforeEach(() => {
    resetRateLimiters();
  });

  it("should allow requests under the limit", async () => {
    const limiter = new RateLimiter("test", 10);
    const start = Date.now();

    for (let i = 0; i < 5; i++) {
      await limiter.acquire();
    }

    const elapsed = Date.now() - start;
    // Should complete almost instantly (well under 1s)
    assert.ok(elapsed < 200, `Took ${elapsed}ms, expected < 200ms`);
  });

  it("should track current rate", async () => {
    const limiter = new RateLimiter("test", 100);

    await limiter.acquire();
    await limiter.acquire();
    await limiter.acquire();

    assert.equal(limiter.currentRate(), 3);
  });

  it("should enforce rate limiting", async () => {
    const limiter = new RateLimiter("test", 3); // 3 per second

    const start = Date.now();

    // First 3 should go through instantly
    await limiter.acquire();
    await limiter.acquire();
    await limiter.acquire();

    const afterFirst3 = Date.now() - start;
    assert.ok(afterFirst3 < 100, `First 3 took ${afterFirst3}ms`);

    // 4th should wait ~1s
    await limiter.acquire();
    const afterWait = Date.now() - start;
    assert.ok(afterWait >= 900, `4th request took ${afterWait}ms, expected >= 900ms`);
  });
});
