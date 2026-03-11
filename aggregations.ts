/**
 * Agrégations côté serveur sur les données tabulaires.
 *
 * Permet de calculer des statistiques (somme, moyenne, min, max, comptage)
 * directement sur les données récupérées, avant de les renvoyer au LLM.
 * Cela évite de transférer des centaines de lignes brutes.
 */

export type AggregationType = "count" | "sum" | "avg" | "min" | "max" | "distinct" | "count_distinct";

export interface AggregationResult {
  column: string;
  operation: AggregationType;
  value: number | string | string[];
  rowCount: number;
}

/**
 * Effectue une agrégation sur un tableau de données
 */
export function aggregate(
  data: Record<string, unknown>[],
  column: string,
  operation: AggregationType
): AggregationResult {
  if (data.length === 0) {
    return { column, operation, value: 0, rowCount: 0 };
  }

  const values = data.map((row) => row[column]).filter((v) => v !== null && v !== undefined);

  switch (operation) {
    case "count":
      return { column, operation, value: values.length, rowCount: data.length };

    case "sum": {
      const nums = values.map(toNumber).filter((n) => !isNaN(n));
      return { column, operation, value: nums.reduce((a, b) => a + b, 0), rowCount: data.length };
    }

    case "avg": {
      const nums = values.map(toNumber).filter((n) => !isNaN(n));
      const avg = nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
      return { column, operation, value: Math.round(avg * 100) / 100, rowCount: data.length };
    }

    case "min": {
      const nums = values.map(toNumber).filter((n) => !isNaN(n));
      return { column, operation, value: nums.length > 0 ? Math.min(...nums) : 0, rowCount: data.length };
    }

    case "max": {
      const nums = values.map(toNumber).filter((n) => !isNaN(n));
      return { column, operation, value: nums.length > 0 ? Math.max(...nums) : 0, rowCount: data.length };
    }

    case "distinct": {
      const unique = [...new Set(values.map(String))].sort();
      return { column, operation, value: unique, rowCount: data.length };
    }

    case "count_distinct": {
      const unique = new Set(values.map(String));
      return { column, operation, value: unique.size, rowCount: data.length };
    }

    default:
      throw new Error(`Unknown aggregation: ${operation}`);
  }
}

/**
 * Effectue plusieurs agrégations d'un coup
 */
export function aggregateMultiple(
  data: Record<string, unknown>[],
  operations: { column: string; operation: AggregationType }[]
): AggregationResult[] {
  return operations.map(({ column, operation }) => aggregate(data, column, operation));
}

/**
 * Group by + agrégation
 */
export function groupByAggregate(
  data: Record<string, unknown>[],
  groupByColumn: string,
  aggColumn: string,
  operation: AggregationType
): { group: string; result: AggregationResult }[] {
  const groups = new Map<string, Record<string, unknown>[]>();

  for (const row of data) {
    const key = String(row[groupByColumn] ?? "(null)");
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(row);
  }

  const results: { group: string; result: AggregationResult }[] = [];
  for (const [key, rows] of groups) {
    results.push({ group: key, result: aggregate(rows, aggColumn, operation) });
  }

  return results.sort((a, b) => a.group.localeCompare(b.group));
}

function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    const cleaned = v.replace(/[,\s]/g, "").replace(",", ".");
    return parseFloat(cleaned);
  }
  return NaN;
}

// ─── Formatage des résultats d'agrégation ────────────────────

export function formatAggregationResult(r: AggregationResult): string {
  const val = Array.isArray(r.value)
    ? r.value.length > 20
      ? r.value.slice(0, 20).join(", ") + ` ... (+${r.value.length - 20})`
      : r.value.join(", ")
    : String(r.value);

  return `  ${r.operation.toUpperCase()}(${r.column}) = ${val}  (sur ${r.rowCount} lignes)`;
}

export function formatGroupByResults(results: { group: string; result: AggregationResult }[]): string {
  if (results.length === 0) return "Aucun résultat.";

  const op = results[0].result.operation;
  const col = results[0].result.column;
  const header = `📊 ${op.toUpperCase()}(${col}) par groupe:\n`;

  const lines = results.map(
    (r) =>
      `  ${r.group}: ${Array.isArray(r.result.value) ? (r.result.value as string[]).join(", ") : r.result.value} (${r.result.rowCount} lignes)`
  );

  return header + lines.join("\n");
}
