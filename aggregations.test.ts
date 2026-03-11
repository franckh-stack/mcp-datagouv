/**
 * Tests — Agrégations
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { aggregate, aggregateMultiple, groupByAggregate, formatAggregationResult, formatGroupByResults } from "../aggregations.js";

const sampleData = [
  { ville: "Paris", population: 2161000, region: "IDF" },
  { ville: "Lyon", population: 522250, region: "ARA" },
  { ville: "Marseille", population: 870731, region: "PACA" },
  { ville: "Toulouse", population: 493465, region: "OCC" },
  { ville: "Bordeaux", population: 257068, region: "NAQ" },
];

describe("aggregate", () => {
  it("should count values", () => {
    const result = aggregate(sampleData, "ville", "count");
    assert.equal(result.value, 5);
    assert.equal(result.rowCount, 5);
  });

  it("should sum numeric values", () => {
    const result = aggregate(sampleData, "population", "sum");
    assert.equal(result.value, 2161000 + 522250 + 870731 + 493465 + 257068);
  });

  it("should calculate average", () => {
    const result = aggregate(sampleData, "population", "avg");
    const expected = (2161000 + 522250 + 870731 + 493465 + 257068) / 5;
    assert.equal(result.value, Math.round(expected * 100) / 100);
  });

  it("should find min", () => {
    const result = aggregate(sampleData, "population", "min");
    assert.equal(result.value, 257068);
  });

  it("should find max", () => {
    const result = aggregate(sampleData, "population", "max");
    assert.equal(result.value, 2161000);
  });

  it("should list distinct values", () => {
    const result = aggregate(sampleData, "region", "distinct");
    assert.ok(Array.isArray(result.value));
    assert.equal((result.value as string[]).length, 5);
    assert.ok((result.value as string[]).includes("IDF"));
  });

  it("should count distinct values", () => {
    const dataWithDups = [...sampleData, { ville: "Villeurbanne", population: 150000, region: "ARA" }];
    const result = aggregate(dataWithDups, "region", "count_distinct");
    assert.equal(result.value, 5);
  });

  it("should handle empty data", () => {
    const result = aggregate([], "population", "sum");
    assert.equal(result.value, 0);
    assert.equal(result.rowCount, 0);
  });

  it("should handle string numbers", () => {
    const data = [
      { prix: "10.5" },
      { prix: "20.3" },
      { prix: "5.2" },
    ];
    const result = aggregate(data, "prix", "sum");
    assert.equal(result.value, 36);
  });
});

describe("aggregateMultiple", () => {
  it("should perform multiple aggregations", () => {
    const results = aggregateMultiple(sampleData, [
      { column: "population", operation: "sum" },
      { column: "population", operation: "avg" },
      { column: "ville", operation: "count" },
    ]);
    assert.equal(results.length, 3);
    assert.equal(results[2].value, 5);
  });
});

describe("groupByAggregate", () => {
  it("should group and aggregate", () => {
    const data = [
      { dept: "69", ville: "Lyon", pop: 522250 },
      { dept: "69", ville: "Villeurbanne", pop: 150000 },
      { dept: "13", ville: "Marseille", pop: 870731 },
      { dept: "13", ville: "Aix", pop: 143097 },
    ];

    const results = groupByAggregate(data, "dept", "pop", "sum");
    assert.equal(results.length, 2);

    const dept13 = results.find((r) => r.group === "13");
    assert.ok(dept13);
    assert.equal(dept13.result.value, 870731 + 143097);

    const dept69 = results.find((r) => r.group === "69");
    assert.ok(dept69);
    assert.equal(dept69.result.value, 522250 + 150000);
  });
});

describe("formatAggregationResult", () => {
  it("should format numeric result", () => {
    const formatted = formatAggregationResult({
      column: "population",
      operation: "sum",
      value: 4304514,
      rowCount: 5,
    });
    assert.ok(formatted.includes("SUM"));
    assert.ok(formatted.includes("population"));
    assert.ok(formatted.includes("4304514"));
  });

  it("should format array result", () => {
    const formatted = formatAggregationResult({
      column: "region",
      operation: "distinct",
      value: ["ARA", "IDF", "PACA"],
      rowCount: 5,
    });
    assert.ok(formatted.includes("ARA"));
    assert.ok(formatted.includes("IDF"));
  });
});

describe("formatGroupByResults", () => {
  it("should format grouped results", () => {
    const results = [
      { group: "IDF", result: { column: "pop", operation: "sum" as const, value: 2161000, rowCount: 1 } },
      { group: "ARA", result: { column: "pop", operation: "sum" as const, value: 672250, rowCount: 2 } },
    ];
    const formatted = formatGroupByResults(results);
    assert.ok(formatted.includes("IDF"));
    assert.ok(formatted.includes("2161000"));
  });

  it("should handle empty results", () => {
    assert.equal(formatGroupByResults([]), "Aucun résultat.");
  });
});
