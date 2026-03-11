/**
 * Outils MCP — data.gouv.fr (catalogue, tabulaire, agrégations)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as api from "./api-client.js";
import * as fmt from "./formatters.js";
import { aggregate, aggregateMultiple, groupByAggregate, formatAggregationResult, formatGroupByResults } from "./aggregations.js";
import type { AggregationType } from "./aggregations.js";
import { getCache } from "./cache.js";

export function registerCatalogTools(server: McpServer): void {
  // ━━━ DATASETS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "search_datasets",
    "Rechercher des jeux de données sur data.gouv.fr. Permet de chercher par mots-clés, tags, organisation, licence, etc. Retourne une liste paginée.",
    {
      q: z.string().optional().describe("Termes de recherche (mots-clés)"),
      tag: z.string().optional().describe("Filtrer par tag"),
      organization: z.string().optional().describe("Filtrer par ID ou slug d'organisation"),
      license: z.string().optional().describe("Filtrer par licence (ex: fr-lo, odc-odbl)"),
      badge: z.enum(["pivotal-data", "spd", "inspire", "hvd", "lsr"]).optional().describe("Filtrer par badge"),
      sort: z.enum(["title", "created", "last_update", "reuses", "followers", "views", "-title", "-created", "-last_update", "-reuses", "-followers", "-views"]).optional().describe("Tri"),
      page: z.number().int().min(1).optional().describe("Page (défaut: 1)"),
      page_size: z.number().int().min(1).max(50).optional().describe("Taille de page (défaut: 20, max: 50)"),
    },
    async (params) => {
      try {
        const result = await api.searchDatasets(params);
        const text = `🔍 ${result.total} jeux de données trouvés (page ${result.page}/${Math.ceil(result.total / result.page_size)})\n\n` +
          result.data.map(fmt.formatDatasetSummary).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_dataset",
    "Obtenir le détail complet d'un jeu de données par identifiant ou slug. Inclut description, ressources, métadonnées.",
    {
      id: z.string().describe("Identifiant technique ou slug du dataset"),
    },
    async ({ id }) => {
      try {
        const dataset = await api.getDataset(id);
        return { content: [{ type: "text", text: fmt.formatDatasetDetail(dataset) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "list_dataset_resources",
    "Lister les ressources (fichiers CSV, JSON, etc.) d'un jeu de données.",
    {
      dataset_id: z.string().describe("ID ou slug du dataset"),
      type: z.enum(["main", "documentation", "update", "api"]).optional().describe("Type de ressource"),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(50).optional(),
    },
    async ({ dataset_id, ...params }) => {
      try {
        const result = await api.getDatasetResources(dataset_id, params);
        const text = `📁 ${result.total} ressources (page ${result.page})\n\n` +
          result.data.map(fmt.formatResourceDetail).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_resource",
    "Obtenir le détail d'une ressource spécifique d'un jeu de données.",
    {
      dataset_id: z.string().describe("ID ou slug du dataset"),
      resource_id: z.string().describe("ID de la ressource"),
    },
    async ({ dataset_id, resource_id }) => {
      try {
        const resource = await api.getResource(dataset_id, resource_id);
        return { content: [{ type: "text", text: fmt.formatResourceDetail(resource) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "download_resource_preview",
    "Télécharger et afficher un aperçu du contenu d'une ressource (CSV, JSON, texte). Limité à 50 Ko par défaut. Utile pour inspecter les premières lignes d'un fichier sans utiliser l'API tabulaire.",
    {
      resource_url: z.string().url().describe("URL directe de la ressource (trouvable via get_resource)"),
      max_bytes: z.number().int().min(1000).max(200000).optional().describe("Taille max en octets (défaut: 50000)"),
    },
    async ({ resource_url, max_bytes }) => {
      try {
        const result = await api.downloadResourcePreview(resource_url, max_bytes ?? 50000);
        const header = result.truncated
          ? `⚠️ Aperçu tronqué (${fmt.formatFileSize(max_bytes ?? 50000)} sur ${fmt.formatFileSize(result.sizeBytes)})\n\n`
          : `📄 Contenu complet (${fmt.formatFileSize(result.sizeBytes)})\n\n`;
        return { content: [{ type: "text", text: header + result.content }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  // ━━━ ORGANISATIONS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "search_organizations",
    "Rechercher des organisations sur data.gouv.fr (ministères, collectivités, associations, etc.).",
    {
      q: z.string().optional().describe("Termes de recherche"),
      badge: z.enum(["public-service", "certified", "association", "company", "local-authority"]).optional().describe("Badge"),
      sort: z.enum(["name", "reuses", "datasets", "followers", "views", "-name", "-reuses", "-datasets", "-followers", "-views"]).optional(),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(50).optional(),
    },
    async (params) => {
      try {
        const result = await api.searchOrganizations(params);
        const text = `🏛️ ${result.total} organisations (page ${result.page}/${Math.ceil(result.total / result.page_size)})\n\n` +
          result.data.map(fmt.formatOrganizationSummary).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_organization",
    "Obtenir le détail d'une organisation par identifiant ou slug.",
    { id: z.string().describe("Identifiant ou slug de l'organisation") },
    async ({ id }) => {
      try {
        const org = await api.getOrganization(id);
        return { content: [{ type: "text", text: fmt.formatOrganizationDetail(org) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "list_organization_datasets",
    "Lister les jeux de données publiés par une organisation.",
    {
      organization_id: z.string().describe("ID ou slug de l'organisation"),
      sort: z.enum(["title", "created", "last_update", "-title", "-created", "-last_update"]).optional(),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(50).optional(),
    },
    async ({ organization_id, ...params }) => {
      try {
        const result = await api.getOrganizationDatasets(organization_id, params);
        const text = `📊 ${result.total} datasets (page ${result.page})\n\n` +
          result.data.map(fmt.formatDatasetSummary).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  // ━━━ RÉUTILISATIONS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "search_reuses",
    "Rechercher des réutilisations de données ouvertes sur data.gouv.fr.",
    {
      q: z.string().optional(),
      tag: z.string().optional(),
      organization: z.string().optional(),
      sort: z.enum(["title", "created", "last_update", "datasets", "followers", "views", "-title", "-created", "-last_update", "-datasets", "-followers", "-views"]).optional(),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(50).optional(),
    },
    async (params) => {
      try {
        const result = await api.searchReuses(params);
        const text = `♻️ ${result.total} réutilisations (page ${result.page})\n\n` +
          result.data.map(fmt.formatReuseSummary).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  // ━━━ API TABULAIRE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "get_tabular_meta",
    "Obtenir les métadonnées d'une ressource tabulaire : colonnes, types, nombre de lignes.",
    {
      resource_id: z.string().describe("ID de la ressource"),
    },
    async ({ resource_id }) => {
      try {
        const meta = await api.getTabularMeta(resource_id);
        return { content: [{ type: "text", text: fmt.formatTabularMeta(meta) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "query_tabular_data",
    "Requêter les données tabulaires d'une ressource data.gouv.fr avec pagination et recherche textuelle.",
    {
      resource_id: z.string().describe("ID de la ressource"),
      q: z.string().optional().describe("Recherche textuelle"),
      sort: z.string().optional().describe("Colonne de tri (préfixer par - pour desc)"),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(100).optional(),
    },
    async ({ resource_id, ...params }) => {
      try {
        const result = await api.queryTabularData(resource_id, params);
        return { content: [{ type: "text", text: fmt.formatTabularData(result.data, result.meta) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "query_tabular_data_filtered",
    "Requêter les données tabulaires avec filtres sur colonnes (valeur exacte).",
    {
      resource_id: z.string().describe("ID de la ressource"),
      filters: z.record(z.string(), z.string()).describe('Filtres colonne→valeur (ex: {"commune": "Paris"})'),
      sort: z.string().optional(),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(100).optional(),
    },
    async ({ resource_id, filters, ...params }) => {
      try {
        const result = await api.queryTabularDataFiltered(resource_id, filters, params);
        return { content: [{ type: "text", text: fmt.formatTabularData(result.data, result.meta) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  // ━━━ AGRÉGATIONS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "aggregate_tabular_data",
    "Calculer des statistiques (somme, moyenne, min, max, comptage, valeurs distinctes) sur les données tabulaires. Évite de transférer des centaines de lignes brutes au LLM.",
    {
      resource_id: z.string().describe("ID de la ressource tabulaire"),
      operations: z.array(z.object({
        column: z.string().describe("Nom de la colonne"),
        operation: z.enum(["count", "sum", "avg", "min", "max", "distinct", "count_distinct"]).describe("Opération"),
      })).min(1).describe("Liste des agrégations à effectuer"),
      filters: z.record(z.string(), z.string()).optional().describe("Filtres optionnels colonne→valeur"),
      page_size: z.number().int().min(1).max(100).optional().describe("Lignes à récupérer pour le calcul (max 100)"),
    },
    async ({ resource_id, operations, filters, page_size }) => {
      try {
        const result = filters
          ? await api.queryTabularDataFiltered(resource_id, filters, { page_size: page_size ?? 100 })
          : await api.queryTabularData(resource_id, { page_size: page_size ?? 100 });

        const results = aggregateMultiple(result.data, operations as { column: string; operation: AggregationType }[]);
        const text = `📊 Agrégations (sur ${result.data.length} lignes récupérées, ${result.meta.total} total):\n\n` +
          results.map(formatAggregationResult).join("\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "group_by_tabular_data",
    "Effectuer un GROUP BY sur les données tabulaires : regrouper par une colonne et calculer une agrégation.",
    {
      resource_id: z.string().describe("ID de la ressource tabulaire"),
      group_by: z.string().describe("Colonne de regroupement"),
      agg_column: z.string().describe("Colonne sur laquelle calculer l'agrégation"),
      operation: z.enum(["count", "sum", "avg", "min", "max", "count_distinct"]).describe("Opération"),
      filters: z.record(z.string(), z.string()).optional(),
      page_size: z.number().int().min(1).max(100).optional(),
    },
    async ({ resource_id, group_by, agg_column, operation, filters, page_size }) => {
      try {
        const result = filters
          ? await api.queryTabularDataFiltered(resource_id, filters, { page_size: page_size ?? 100 })
          : await api.queryTabularData(resource_id, { page_size: page_size ?? 100 });

        const grouped = groupByAggregate(result.data, group_by, agg_column, operation as AggregationType);
        const text = `(sur ${result.data.length} lignes récupérées, ${result.meta.total} total)\n\n` +
          formatGroupByResults(grouped);
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  // ━━━ RÉFÉRENTIELS ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "list_licenses",
    "Lister les licences disponibles sur data.gouv.fr.",
    {},
    async () => {
      try {
        const licenses = await api.listLicenses();
        return { content: [{ type: "text", text: "📜 Licences:\n\n" + JSON.stringify(licenses, null, 2) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "list_frequencies",
    "Lister les fréquences de mise à jour disponibles.",
    {},
    async () => {
      try {
        const freqs = await api.listFrequencies();
        return { content: [{ type: "text", text: "🔄 Fréquences:\n\n" + JSON.stringify(freqs, null, 2) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "search_tags",
    "Rechercher des tags/thématiques utilisés sur data.gouv.fr.",
    {
      q: z.string().optional(),
      page: z.number().int().min(1).optional(),
      page_size: z.number().int().min(1).max(50).optional(),
    },
    async (params) => {
      try {
        const result = await api.listTags(params);
        const text = result.data.map((t) => `  🏷️ ${t.text} (${t.counts} datasets)`).join("\n");
        return { content: [{ type: "text", text: `Tags (${result.total} total):\n${text}` }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  // ━━━ CACHE ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

  server.tool(
    "cache_stats",
    "Afficher les statistiques du cache mémoire (taille, taux de hit, etc.). Outil de diagnostic.",
    {},
    async () => {
      const stats = getCache().stats();
      return {
        content: [{
          type: "text",
          text: `🗄️ Cache:\n  Entrées: ${stats.size}\n  Hits: ${stats.hits}\n  Misses: ${stats.misses}\n  Taux de hit: ${stats.hitRate}`,
        }],
      };
    }
  );

  server.tool(
    "cache_clear",
    "Vider le cache mémoire. Utile si les données semblent obsolètes.",
    {},
    async () => {
      getCache().clear();
      return { content: [{ type: "text", text: "✅ Cache vidé." }] };
    }
  );
}
