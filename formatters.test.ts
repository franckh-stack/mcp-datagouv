/**
 * Tests — Formatters
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatDatasetSummary,
  formatDatasetDetail,
  formatResourceDetail,
  formatOrganizationSummary,
  formatCommune,
  formatDepartement,
  formatRegion,
  formatAdresseFeature,
  formatTabularData,
  formatFileSize,
} from "../formatters.js";

describe("formatDatasetSummary", () => {
  it("should format a dataset with organization", () => {
    const result = formatDatasetSummary({
      id: "abc123", title: "Test Dataset", slug: "test-dataset",
      description: "desc", created_at: "2024-01-01", last_modified: "2024-06-01",
      last_update: "2024-06-01", license: "fr-lo", frequency: "monthly",
      tags: ["test", "open-data"], organization: { id: "org1", name: "Test Org", slug: "test-org" },
      owner: null, resources: [], metrics: {}, page: "https://example.com",
      uri: "https://example.com", featured: false, archived: false,
    });
    assert.ok(result.includes("Test Dataset"));
    assert.ok(result.includes("Test Org"));
    assert.ok(result.includes("fr-lo"));
    assert.ok(result.includes("test, open-data"));
  });

  it("should handle owner when no organization", () => {
    const result = formatDatasetSummary({
      id: "abc", title: "Test", slug: "test", description: "",
      created_at: "", last_modified: "", last_update: "", license: "",
      frequency: "", tags: [], organization: null,
      owner: { id: "u1", first_name: "Jean", last_name: "Dupont" },
      resources: [], metrics: {}, page: "", uri: "", featured: false, archived: false,
    });
    assert.ok(result.includes("Jean Dupont"));
  });
});

describe("formatResourceDetail", () => {
  it("should format a resource", () => {
    const result = formatResourceDetail({
      id: "res1", title: "data.csv", description: "CSV file",
      url: "https://example.com/data.csv", type: "main", format: "csv",
      filesize: 1048576, mime: "text/csv", checksum: null,
      created_at: "2024-01-01", last_modified: "2024-06-01",
    });
    assert.ok(result.includes("data.csv"));
    assert.ok(result.includes("csv"));
    assert.ok(result.includes("1.0 MB"));
  });
});

describe("formatCommune", () => {
  it("should format a commune", () => {
    const result = formatCommune({
      nom: "Paris", code: "75056",
      codesPostaux: ["75001", "75002", "75003"],
      codeDepartement: "75", codeRegion: "11",
      population: 2161000,
    });
    assert.ok(result.includes("Paris"));
    assert.ok(result.includes("75056"));
    assert.ok(result.includes("2 161 000") || result.includes("2161000") || result.includes("2,161,000"));
  });
});

describe("formatDepartement", () => {
  it("should format a departement", () => {
    const result = formatDepartement({ nom: "Nord", code: "59", codeRegion: "32" });
    assert.ok(result.includes("59"));
    assert.ok(result.includes("Nord"));
  });
});

describe("formatRegion", () => {
  it("should format a region", () => {
    const result = formatRegion({ nom: "Hauts-de-France", code: "32" });
    assert.ok(result.includes("Hauts-de-France"));
  });
});

describe("formatAdresseFeature", () => {
  it("should format an address feature", () => {
    const result = formatAdresseFeature({
      type: "Feature",
      geometry: { type: "Point", coordinates: [2.3522, 48.8566] },
      properties: {
        label: "8 Boulevard du Port, 80000 Amiens",
        score: 0.95, id: "addr1", name: "8 Boulevard du Port",
        postcode: "80000", citycode: "80021", city: "Amiens",
        context: "80, Somme, Hauts-de-France",
        type: "housenumber", importance: 0.6,
        x: 649328.7, y: 6977999.2,
      },
    });
    assert.ok(result.includes("8 Boulevard du Port"));
    assert.ok(result.includes("Amiens"));
    assert.ok(result.includes("95%"));
    assert.ok(result.includes("48.8566"));
  });
});

describe("formatTabularData", () => {
  it("should format tabular data with meta", () => {
    const data = [
      { nom: "Paris", pop: 2161000 },
      { nom: "Lyon", pop: 522250 },
    ];
    const result = formatTabularData(data, { total: 100, page: 1, page_size: 20 });
    assert.ok(result.includes("100 résultats"));
    assert.ok(result.includes("Paris"));
    assert.ok(result.includes("Lyon"));
  });

  it("should handle empty data", () => {
    assert.equal(formatTabularData([]), "Aucune donnée trouvée.");
  });
});

describe("formatFileSize", () => {
  it("should format bytes", () => assert.equal(formatFileSize(500), "500 B"));
  it("should format KB", () => assert.equal(formatFileSize(2048), "2.0 KB"));
  it("should format MB", () => assert.equal(formatFileSize(1048576), "1.0 MB"));
  it("should format GB", () => assert.equal(formatFileSize(1073741824), "1.0 GB"));
});
