#!/usr/bin/env node

/**
 * MCP Server — data.gouv.fr Open Data v2
 *
 * Serveur MCP permettant d'interroger les données ouvertes de data.gouv.fr
 * et de l'écosystème associé (API Geo, API Adresse, API Tabulaire).
 *
 * Transport : STDIO (défaut) ou HTTP Streamable (via MCP_TRANSPORT=http)
 *
 * Configuration : via variables d'environnement (voir config.ts)
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { getConfig } from "./config.js";
import { createLogger } from "./logger.js";
import { registerCatalogTools } from "./tools.js";
import { registerGeoTools } from "./tools-geo.js";
import { registerAdresseTools } from "./tools-adresse.js";
import { registerPrompts } from "./prompts.js";
import { registerResources } from "./resources.js";

const log = createLogger("main");

function createServer(): McpServer {
  const config = getConfig();

  const server = new McpServer({
    name: "mcp-datagouv",
    version: "2.0.0",
    description:
      "Serveur MCP pour les Open Data de data.gouv.fr — " +
      "catalogue de données, API tabulaire, découpage administratif, géocodage. " +
      "Couvre 74 000+ jeux de données publics français.",
  });

  // ── Outils catalogue (toujours actifs) ──
  registerCatalogTools(server);
  log.info("Registered catalog tools (datasets, organizations, reuses, tabular, aggregations)");

  // ── Outils Geo (optionnel) ──
  if (config.enableGeo) {
    registerGeoTools(server);
    log.info("Registered geo tools (communes, departements, regions)");
  }

  // ── Outils Adresse (optionnel) ──
  if (config.enableAdresse) {
    registerAdresseTools(server);
    log.info("Registered adresse tools (geocoding, reverse geocoding)");
  }

  // ── Prompts prédéfinis ──
  registerPrompts(server);
  log.info("Registered MCP prompts");

  // ── Resources dynamiques ──
  registerResources(server);
  log.info("Registered MCP resources");

  return server;
}

async function main() {
  const config = getConfig();
  const server = createServer();

  if (config.transport === "http") {
    // ── Transport HTTP Streamable ──
    try {
      // Import dynamique pour ne pas échouer si le module n'existe pas
      const { StreamableHTTPServerTransport } = await import(
        "@modelcontextprotocol/sdk/server/streamableHttp.js"
      );
      const http = await import("node:http");

      const httpServer = http.createServer(async (req, res) => {
        // Endpoint MCP
        if (req.url === "/mcp" || req.url === "/") {
          const transport = new StreamableHTTPServerTransport("/mcp");
          await server.connect(transport);
          await transport.handleRequest(req, res);
        } else if (req.url === "/health") {
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ status: "ok", version: "2.0.0" }));
        } else {
          res.writeHead(404);
          res.end("Not found");
        }
      });

      httpServer.listen(config.httpPort, () => {
        log.info(`HTTP server listening on port ${config.httpPort}`);
        console.error(`✅ mcp-datagouv HTTP server started on port ${config.httpPort}`);
      });
    } catch (e) {
      log.error("Failed to start HTTP transport. Ensure @modelcontextprotocol/sdk supports StreamableHTTPServerTransport.", {
        error: (e as Error).message,
      });
      console.error("❌ HTTP transport not available, falling back to STDIO");
      // Fallback STDIO
      const transport = new StdioServerTransport();
      await server.connect(transport);
      console.error("✅ mcp-datagouv server started (STDIO fallback)");
    }
  } else {
    // ── Transport STDIO (défaut) ──
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("✅ mcp-datagouv v2.0.0 started (STDIO)");
    console.error(`   Modules: catalog${config.enableGeo ? " + geo" : ""}${config.enableAdresse ? " + adresse" : ""}${config.enableTabular ? " + tabular" : ""}`);
    console.error(`   Log level: ${config.logLevel}`);
    if (config.apiKey) console.error("   API key: configured");
  }
}

main().catch((error) => {
  console.error("❌ Fatal error:", error);
  process.exit(1);
});
