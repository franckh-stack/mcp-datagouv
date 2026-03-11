/**
 * MCP Resources — Ressources dynamiques exposées au client
 *
 * Fournit du contexte persistant :
 * - Résumé de la plateforme data.gouv.fr
 * - Configuration active du serveur
 * - Datasets récemment consultés (historique de session)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { getConfig } from "./config.js";
import { getCache } from "./cache.js";

/** Historique des datasets consultés durant la session */
const recentDatasets: { id: string; title: string; timestamp: string }[] = [];

export function trackDatasetAccess(id: string, title: string): void {
  // Éviter les doublons consécutifs
  if (recentDatasets.length > 0 && recentDatasets[recentDatasets.length - 1].id === id) return;
  recentDatasets.push({ id, title, timestamp: new Date().toISOString() });
  // Garder les 50 derniers
  if (recentDatasets.length > 50) recentDatasets.shift();
}

export function getRecentDatasets(): typeof recentDatasets {
  return [...recentDatasets];
}

export function registerResources(server: McpServer): void {

  // ─── Plateforme info ──────────────────────────────────────

  server.resource(
    "platform-info",
    "datagouv://platform-info",
    {
      description: "Informations sur la plateforme data.gouv.fr et les APIs disponibles",
      mimeType: "text/plain",
    },
    async () => ({
      contents: [{
        uri: "datagouv://platform-info",
        mimeType: "text/plain",
        text: `# data.gouv.fr — Plateforme ouverte des données publiques françaises

## APIs disponibles via ce serveur MCP

### 1. API Catalogue (https://www.data.gouv.fr/api/1/)
- Recherche et consultation de 74 000+ jeux de données
- Organisations, réutilisations, tags, licences
- Pas d'authentification requise en lecture

### 2. API Tabulaire (https://tabular-api.data.gouv.fr/api/)
- Requêtes directes sur les données CSV/JSON référencées
- Filtrage, tri, pagination
- Rate limit : 100 req/s
- Beta

### 3. API Geo (https://geo.api.gouv.fr/)
- Communes, départements, régions de France
- Recherche par nom, code, coordonnées GPS
- Données du COG (Code Officiel Géographique)

### 4. API Adresse (https://api-adresse.data.gouv.fr/)
- Géocodage : adresse → coordonnées GPS
- Reverse geocoding : coordonnées → adresse
- Base Adresse Nationale (BAN)

## Identifiants
- Les datasets et organisations sont identifiables par ID technique (ex: 5bbb6d6cff66bd4dc17bfd5a) ou par slug
- Les ressources sont identifiées par un UUID

## Licences courantes
- fr-lo : Licence Ouverte / Open Licence 2.0
- odc-odbl : Open Database License
- notspecified : non spécifiée`,
      }],
    })
  );

  // ─── Configuration active ─────────────────────────────────

  server.resource(
    "server-config",
    "datagouv://server-config",
    {
      description: "Configuration active du serveur MCP data.gouv.fr",
      mimeType: "application/json",
    },
    async () => {
      const config = getConfig();
      const stats = getCache().stats();
      return {
        contents: [{
          uri: "datagouv://server-config",
          mimeType: "application/json",
          text: JSON.stringify({
            version: "2.0.0",
            transport: config.transport,
            modules: {
              geo: config.enableGeo,
              adresse: config.enableAdresse,
              tabular: config.enableTabular,
            },
            rateLimits: {
              catalog: config.catalogRateLimit + "/s",
              tabular: config.tabularRateLimit + "/s",
            },
            cache: {
              defaultTtl: config.cacheTtlDefault + "ms",
              referentialsTtl: config.cacheTtlReferentials + "ms",
              ...stats,
            },
            httpTimeout: config.httpTimeout + "ms",
            maxRetries: config.maxRetries,
            authenticated: !!config.apiKey,
          }, null, 2),
        }],
      };
    }
  );

  // ─── Historique de session ─────────────────────────────────

  server.resource(
    "recent-datasets",
    "datagouv://recent-datasets",
    {
      description: "Datasets récemment consultés durant cette session MCP",
      mimeType: "application/json",
    },
    async () => ({
      contents: [{
        uri: "datagouv://recent-datasets",
        mimeType: "application/json",
        text: JSON.stringify(getRecentDatasets(), null, 2),
      }],
    })
  );
}
