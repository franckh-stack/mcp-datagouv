/**
 * Client HTTP robuste pour toutes les APIs.
 *
 * Fonctionnalités :
 * - Retry avec backoff exponentiel sur erreurs transitoires (429, 5xx)
 * - Cache mémoire avec TTL configurable
 * - Rate limiting par domaine
 * - Timeout configurable
 * - Logging structuré
 * - Support API Key optionnelle
 */

import { getConfig } from "./config.js";
import { getCache } from "./cache.js";
import { getRateLimiter } from "./rate-limiter.js";
import { createLogger } from "./logger.js";

const log = createLogger("http-client");

export interface FetchOptions {
  /** TTL du cache en ms. 0 = pas de cache */
  cacheTtl?: number;
  /** Nom du rate limiter à utiliser */
  rateLimiterName?: string;
  /** Max requêtes/seconde pour le rate limiter */
  rateLimiterMax?: number;
  /** Inclure l'API key dans les headers */
  useApiKey?: boolean;
  /** Timeout override en ms */
  timeout?: number;
  /** Nombre de retries override */
  maxRetries?: number;
}

const RETRYABLE_STATUS = new Set([429, 500, 502, 503, 504]);

export async function fetchJson<T>(url: string, options: FetchOptions = {}): Promise<T> {
  const config = getConfig();
  const cache = getCache();
  const cacheTtl = options.cacheTtl ?? 0;
  const maxRetries = options.maxRetries ?? config.maxRetries;
  const timeout = options.timeout ?? config.httpTimeout;

  // ── Check cache ──
  if (cacheTtl > 0) {
    const cached = cache.get<T>(url);
    if (cached !== undefined) {
      return cached;
    }
  }

  // ── Rate limiting ──
  if (options.rateLimiterName) {
    const limiter = getRateLimiter(
      options.rateLimiterName,
      options.rateLimiterMax ?? 30
    );
    await limiter.acquire();
  }

  // ── Fetch with retry ──
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const headers: Record<string, string> = {
        Accept: "application/json",
        "User-Agent": "mcp-datagouv/2.0",
      };

      if (options.useApiKey && config.apiKey) {
        headers["X-API-KEY"] = config.apiKey;
      }

      log.debug(`Fetching ${url}`, { attempt, maxRetries });

      const response = await fetch(url, {
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        if (RETRYABLE_STATUS.has(response.status) && attempt < maxRetries) {
          const retryAfter = response.headers.get("Retry-After");
          const waitMs = retryAfter
            ? parseInt(retryAfter, 10) * 1000
            : Math.min(1000 * Math.pow(2, attempt), 10000); // Backoff exponentiel, max 10s
          log.warn(`Retryable error ${response.status}, waiting ${waitMs}ms`, {
            url,
            attempt,
            status: response.status,
          });
          await sleep(waitMs);
          continue;
        }

        const text = await response.text().catch(() => "");
        throw new Error(
          `API error ${response.status}: ${response.statusText}${text ? ` — ${text.substring(0, 300)}` : ""}`
        );
      }

      const data = (await response.json()) as T;

      // ── Store in cache ──
      if (cacheTtl > 0) {
        cache.set(url, data, cacheTtl);
      }

      return data;
    } catch (e) {
      lastError = e as Error;

      if ((e as Error).name === "AbortError") {
        log.warn("Request timed out", { url, timeout, attempt });
        if (attempt < maxRetries) {
          await sleep(1000 * Math.pow(2, attempt));
          continue;
        }
        throw new Error(`Request timed out after ${timeout}ms: ${url}`);
      }

      // Si c'est une erreur non-retryable (ex: 404), on ne retry pas
      if ((e as Error).message?.startsWith("API error")) {
        throw e;
      }

      // Erreur réseau → retry
      if (attempt < maxRetries) {
        const waitMs = 1000 * Math.pow(2, attempt);
        log.warn("Network error, retrying", { url, attempt, error: (e as Error).message });
        await sleep(waitMs);
        continue;
      }
    }
  }

  throw lastError ?? new Error(`Failed to fetch ${url}`);
}

/** Construire une URL avec query parameters */
export function buildUrl(
  base: string,
  path: string,
  params?: Record<string, string | number | boolean | undefined>
): string {
  const url = new URL(`${base}${path}`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
