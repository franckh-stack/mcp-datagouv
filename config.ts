/**
 * Configuration centralisée du serveur MCP data.gouv.fr
 *
 * Toutes les options sont configurables via variables d'environnement
 * ou fichier .env (chargé manuellement si besoin).
 */

export interface Config {
  /** Clé API data.gouv.fr (optionnelle, pour écriture) */
  apiKey: string | undefined;

  /** Transport MCP : "stdio" ou "http" */
  transport: "stdio" | "http";

  /** Port HTTP (si transport=http) */
  httpPort: number;

  /** Niveau de log : "debug" | "info" | "warn" | "error" | "silent" */
  logLevel: "debug" | "info" | "warn" | "error" | "silent";

  /** Taille de page par défaut pour les requêtes paginées */
  defaultPageSize: number;

  /** Timeout HTTP en ms */
  httpTimeout: number;

  /** Nombre max de retries sur erreurs transitoires */
  maxRetries: number;

  /** Durée de cache TTL par défaut (ms) */
  cacheTtlDefault: number;

  /** Durée de cache TTL pour les référentiels (ms) — licences, fréquences */
  cacheTtlReferentials: number;

  /** Activer/désactiver les modules */
  enableGeo: boolean;
  enableAdresse: boolean;
  enableTabular: boolean;

  /** Rate limit: requêtes par seconde pour l'API tabulaire */
  tabularRateLimit: number;

  /** Rate limit: requêtes par seconde pour l'API catalogue */
  catalogRateLimit: number;
}

function envStr(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

function envInt(key: string, fallback: number): number {
  const val = process.env[key];
  if (val === undefined) return fallback;
  const n = parseInt(val, 10);
  return isNaN(n) ? fallback : n;
}

function envBool(key: string, fallback: boolean): boolean {
  const val = process.env[key];
  if (val === undefined) return fallback;
  return val === "true" || val === "1" || val === "yes";
}

export function loadConfig(): Config {
  return {
    apiKey: process.env.DATAGOUV_API_KEY || undefined,
    transport: (envStr("MCP_TRANSPORT", "stdio") as Config["transport"]),
    httpPort: envInt("MCP_HTTP_PORT", 3000),
    logLevel: envStr("MCP_LOG_LEVEL", "info") as Config["logLevel"],
    defaultPageSize: envInt("MCP_DEFAULT_PAGE_SIZE", 20),
    httpTimeout: envInt("MCP_HTTP_TIMEOUT", 30000),
    maxRetries: envInt("MCP_MAX_RETRIES", 3),
    cacheTtlDefault: envInt("MCP_CACHE_TTL", 5 * 60 * 1000), // 5 min
    cacheTtlReferentials: envInt("MCP_CACHE_TTL_REF", 6 * 60 * 60 * 1000), // 6h
    enableGeo: envBool("MCP_ENABLE_GEO", true),
    enableAdresse: envBool("MCP_ENABLE_ADRESSE", true),
    enableTabular: envBool("MCP_ENABLE_TABULAR", true),
    tabularRateLimit: envInt("MCP_TABULAR_RATE_LIMIT", 80), // 80/s (marge sous 100)
    catalogRateLimit: envInt("MCP_CATALOG_RATE_LIMIT", 30),
  };
}

/** Singleton global config */
let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) {
    _config = loadConfig();
  }
  return _config;
}

/** Reset config (pour les tests) */
export function resetConfig(): void {
  _config = null;
}
