/**
 * Rate Limiter basé sur un sliding window (fenêtre glissante).
 * Empêche de dépasser un nombre max de requêtes par seconde
 * pour chaque domaine d'API.
 */

import { createLogger } from "./logger.js";

const log = createLogger("rate-limiter");

export class RateLimiter {
  private timestamps: number[] = [];
  private readonly maxPerSecond: number;
  private readonly name: string;

  constructor(name: string, maxPerSecond: number) {
    this.name = name;
    this.maxPerSecond = maxPerSecond;
  }

  /** Attend si nécessaire avant d'autoriser la requête */
  async acquire(): Promise<void> {
    const now = Date.now();
    // Nettoyer les timestamps > 1 seconde
    this.timestamps = this.timestamps.filter((t) => now - t < 1000);

    if (this.timestamps.length >= this.maxPerSecond) {
      const oldest = this.timestamps[0];
      const waitMs = 1000 - (now - oldest) + 10; // +10ms de marge
      log.debug(`Rate limit reached for ${this.name}, waiting ${waitMs}ms`);
      await sleep(waitMs);
      return this.acquire(); // Réessayer après attente
    }

    this.timestamps.push(Date.now());
  }

  /** Stats */
  currentRate(): number {
    const now = Date.now();
    return this.timestamps.filter((t) => now - t < 1000).length;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Registry de rate limiters par domaine */
const limiters = new Map<string, RateLimiter>();

export function getRateLimiter(name: string, maxPerSecond: number): RateLimiter {
  let limiter = limiters.get(name);
  if (!limiter) {
    limiter = new RateLimiter(name, maxPerSecond);
    limiters.set(name, limiter);
  }
  return limiter;
}

/** Reset (pour les tests) */
export function resetRateLimiters(): void {
  limiters.clear();
}
