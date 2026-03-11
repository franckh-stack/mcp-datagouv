/**
 * Outils MCP — API Adresse (api-adresse.data.gouv.fr)
 * Géocodage et reverse geocoding.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import * as adresse from "./api-adresse.js";
import * as fmt from "./formatters.js";

export function registerAdresseTools(server: McpServer): void {

  server.tool(
    "geocode_address",
    "Géocoder une adresse française : convertir une adresse textuelle en coordonnées GPS. Utilise l'API Adresse de data.gouv.fr (Base Adresse Nationale).",
    {
      q: z.string().describe("Adresse à géocoder (ex: '8 bd du Port, Amiens')"),
      limit: z.number().int().min(1).max(20).optional().describe("Nombre max de résultats"),
      type: z.enum(["housenumber", "street", "locality", "municipality"]).optional().describe("Type de résultat"),
      postcode: z.string().optional().describe("Filtrer par code postal"),
      citycode: z.string().optional().describe("Filtrer par code INSEE de commune"),
      lat: z.number().optional().describe("Latitude pour biaiser les résultats géographiquement"),
      lon: z.number().optional().describe("Longitude pour biaiser les résultats"),
    },
    async (params) => {
      try {
        const result = await adresse.searchAdresse(params);
        if (result.features.length === 0) {
          return { content: [{ type: "text", text: "Aucune adresse trouvée." }] };
        }
        const text = `📍 ${result.features.length} résultats pour "${result.query}":\n\n` +
          result.features.map(fmt.formatAdresseFeature).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );

  server.tool(
    "reverse_geocode",
    "Reverse géocodage : convertir des coordonnées GPS en adresse française. Utilise l'API Adresse de data.gouv.fr.",
    {
      lat: z.number().describe("Latitude"),
      lon: z.number().describe("Longitude"),
      type: z.enum(["housenumber", "street", "locality", "municipality"]).optional().describe("Type de résultat"),
    },
    async (params) => {
      try {
        const result = await adresse.reverseGeocode(params);
        if (result.features.length === 0) {
          return { content: [{ type: "text", text: "Aucune adresse trouvée à ces coordonnées." }] };
        }
        const text = `📍 Adresses à (${params.lat}, ${params.lon}):\n\n` +
          result.features.map(fmt.formatAdresseFeature).join("\n\n");
        return { content: [{ type: "text", text }] };
      } catch (e) {
        return { content: [{ type: "text", text: `Erreur: ${(e as Error).message}` }], isError: true };
      }
    }
  );
}
