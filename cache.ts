/**
 * Cache mémoire avec TTL (Time-To-Live).
 * Utilisé pour éviter les appels API redondants.
 */

import { createLogger } from "./logger.js";

const log = createLogger("cache");

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private hits = 0;
  private misses = 0;

  /** Récupérer une valeur du cache */
  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses++;
      return undefined;
    }
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      this.misses++;
      log.debug("Cache expired", { key });
      return undefined;
    }
    this.hits++;
    log.debug("Cache hit", { key });
    return entry.value as T;
  }

  /** Stocker une valeur avec un TTL en millisecondes */
  set<T>(key: string, value: T, ttlMs: number): void {
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlMs,
    });
    log.debug("Cache set", { key, ttlMs });
  }

  /** Vérifier si une clé existe et n'est pas expirée */
  has(key: string): boolean {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  /** Invalider une clé */
  delete(key: string): boolean {
    return this.store.delete(key);
  }

  /** Invalider toutes les clés correspondant à un préfixe */
  deleteByPrefix(prefix: string): number {
    let count = 0;
    for (const key of this.store.keys()) {
      if (key.startsWith(prefix)) {
        this.store.delete(key);
        count++;
      }
    }
    return count;
  }

  /** Vider entièrement le cache */
  clear(): void {
    this.store.clear();
    this.hits = 0;
    this.misses = 0;
    log.info("Cache cleared");
  }

  /** Nettoyer les entrées expirées */
  prune(): number {
    const now = Date.now();
    let count = 0;
    for (const [key, entry] of this.store) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
        count++;
      }
    }
    if (count > 0) {
      log.debug("Cache pruned", { removed: count });
    }
    return count;
  }

  /** Statistiques du cache */
  stats(): { size: number; hits: number; misses: number; hitRate: string } {
    const total = this.hits + this.misses;
    return {
      size: this.store.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: total > 0 ? `${((this.hits / total) * 100).toFixed(1)}%` : "N/A",
    };
  }
}

/** Singleton global du cache */
let _cache: MemoryCache | null = null;

export function getCache(): MemoryCache {
  if (!_cache) {
    _cache = new MemoryCache();
    // Nettoyage automatique toutes les 5 minutes
    setInterval(() => _cache?.prune(), 5 * 60 * 1000).unref();
  }
  return _cache;
}

/** Reset cache (pour les tests) */
export function resetCache(): void {
  _cache?.clear();
  _cache = null;
}
