/**
 * Tests — Cache mémoire
 */

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { MemoryCache } from "../cache.js";

describe("MemoryCache", () => {
  let cache: MemoryCache;

  beforeEach(() => {
    cache = new MemoryCache();
  });

  it("should store and retrieve values", () => {
    cache.set("key1", "value1", 60000);
    assert.equal(cache.get("key1"), "value1");
  });

  it("should return undefined for missing keys", () => {
    assert.equal(cache.get("missing"), undefined);
  });

  it("should return undefined for expired keys", async () => {
    cache.set("key1", "value1", 1); // 1ms TTL
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(cache.get("key1"), undefined);
  });

  it("should support has()", () => {
    cache.set("key1", "value1", 60000);
    assert.equal(cache.has("key1"), true);
    assert.equal(cache.has("missing"), false);
  });

  it("should delete keys", () => {
    cache.set("key1", "value1", 60000);
    assert.equal(cache.delete("key1"), true);
    assert.equal(cache.get("key1"), undefined);
  });

  it("should delete by prefix", () => {
    cache.set("datasets:1", "a", 60000);
    cache.set("datasets:2", "b", 60000);
    cache.set("orgs:1", "c", 60000);
    assert.equal(cache.deleteByPrefix("datasets:"), 2);
    assert.equal(cache.has("datasets:1"), false);
    assert.equal(cache.has("orgs:1"), true);
  });

  it("should clear all entries", () => {
    cache.set("a", 1, 60000);
    cache.set("b", 2, 60000);
    cache.clear();
    assert.equal(cache.get("a"), undefined);
    assert.equal(cache.stats().size, 0);
  });

  it("should prune expired entries", async () => {
    cache.set("short", "a", 1);
    cache.set("long", "b", 60000);
    await new Promise((r) => setTimeout(r, 10));
    const pruned = cache.prune();
    assert.equal(pruned, 1);
    assert.equal(cache.has("long"), true);
  });

  it("should track hit/miss stats", () => {
    cache.set("key", "val", 60000);
    cache.get("key");    // hit
    cache.get("key");    // hit
    cache.get("miss");   // miss
    const stats = cache.stats();
    assert.equal(stats.hits, 2);
    assert.equal(stats.misses, 1);
    assert.equal(stats.hitRate, "66.7%");
  });

  it("should handle complex objects", () => {
    const obj = { name: "test", nested: { data: [1, 2, 3] } };
    cache.set("obj", obj, 60000);
    const retrieved = cache.get<typeof obj>("obj");
    assert.deepEqual(retrieved, obj);
  });
});
