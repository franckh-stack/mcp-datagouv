/**
 * Outils MCP — API Découpage Administratif (geo.api.gouv.fr)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as geo from "./api-geo.js";
import * as fmt from "./formatters.js";

export function registerGeoTools(server: McpServer): void {

  server.tool(
    "search_communes",
    "Rechercher des communes françaises par nom, code postal, code INSEE, département ou coordonnées GPS. Utilise l'API geo.api.gouv.fr.",
    {
      nom: z.string().optional().describe("Nom de la commune (recherche floue)"),
      code: z.string().optional().describe("Code INSEE de la commune"),
      codePostal: z.string().optional().describe("Code postal"),
      codeDepartement: z.string().optional().describe("Code département (ex: 75, 2A)"),
      codeRegion: z.string().optional().describe("Code région"),
      lat: z.number().optional().describe("Latitude (pour recherche géographique)"),
      lon: z.number().optional().describe("Longitude (pour recherche géographique)"),
      limit: z.number().int().min(1).max(100).optional().describe("Nombre max de résultats"),
    },
    async (params) => {
      try {
        const communes = await geo.searchCommunes(params);
        if (communes.length === 0) {
          return { content: [{ type: "text", text: "Aucune commune trouvée." }] };
        }
        const text = `🏘️ ${communes.length} communes trouvées:\n\n` +
          communes.map(fmt.formatCommune).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_commune",
    "Obtenir le détail d'une commune par son code INSEE.",
    {
      code: z.string().describe("Code INSEE de la commune (ex: 75056 pour Paris)"),
    },
    async ({ code }) => {
      try {
        const commune = await geo.getCommune(code);
        return { content: [{ type: "text", text: fmt.formatCommune(commune) }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "list_departements",
    "Lister les départements français, optionnellement filtrés par région.",
    {
      codeRegion: z.string().optional().describe("Filtrer par code région"),
    },
    async (params) => {
      try {
        const deps = params.codeRegion
          ? await geo.getRegionDepartements(params.codeRegion)
          : await geo.listDepartements();
        const text = `📍 ${deps.length} départements:\n\n` +
          deps.map(fmt.formatDepartement).join("\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_departement_communes",
    "Lister toutes les communes d'un département.",
    {
      code: z.string().describe("Code du département (ex: 59, 2A)"),
      limit: z.number().int().min(1).max(500).optional().describe("Nombre max de résultats"),
    },
    async ({ code, limit }) => {
      try {
        const communes = await geo.getDepartementCommunes(code, { limit });
        const text = `🏘️ ${communes.length} communes dans le département ${code}:\n\n` +
          communes.map(fmt.formatCommune).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "list_regions",
    "Lister toutes les régions françaises.",
    {},
    async () => {
      try {
        const regions = await geo.listRegions();
        const text = `🗺️ ${regions.length} régions:\n\n` +
          regions.map(fmt.formatRegion).join("\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );
}
