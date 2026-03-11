/**
 * Helpers de formatage pour rendre les résultats lisibles par le LLM.
 * Version 2 : support étendu (geo, adresse, agrégations).
 */

import type { Dataset, Organization, Resource, Reuse, TabularMeta } from "./api-client.js";
import type { Commune, Departement, Region } from "./api-geo.js";
import type { AdresseFeature } from "./api-adresse.js";

// ─── Datasets ────────────────────────────────────────────────

export function formatDatasetSummary(d: Dataset): string {
  const org = d.organization ? d.organization.name : d.owner ? `${d.owner.first_name} ${d.owner.last_name}` : "Inconnu";
  const tags = d.tags?.length ? d.tags.join(", ") : "aucun";
  const resources = d.resources?.length ?? 0;
  return [
    `📊 ${d.title}`,
    `   ID: ${d.id}`,
    `   Slug: ${d.slug}`,
    `   Producteur: ${org}`,
    `   Licence: ${d.license || "non spécifiée"}`,
    `   Fréquence: ${d.frequency || "inconnue"}`,
    `   Dernière MAJ: ${d.last_update || d.last_modified}`,
    `   Tags: ${tags}`,
    `   Ressources: ${resources}`,
    `   Page: ${d.page}`,
  ].join("\n");
}

export function formatDatasetDetail(d: Dataset): string {
  const summary = formatDatasetSummary(d);
  const desc = d.description
    ? `\n\n📝 Description:\n${d.description.substring(0, 1500)}${d.description.length > 1500 ? "..." : ""}`
    : "";
  const resourceList = d.resources?.length
    ? "\n\n📁 Ressources:\n" +
      d.resources
        .map(
          (r, i) =>
            `  ${i + 1}. ${r.title || "Sans titre"} (${r.format || "?"}) — ${r.id}\n     URL: ${r.url}\n     Taille: ${r.filesize ? formatFileSize(r.filesize) : "inconnue"}`
        )
        .join("\n")
    : "";
  return summary + desc + resourceList;
}

// ─── Resources ───────────────────────────────────────────────

export function formatResourceDetail(r: Resource): string {
  return [
    `📁 ${r.title || "Sans titre"}`,
    `   ID: ${r.id}`,
    `   Format: ${r.format || "inconnu"}`,
    `   Type: ${r.type}`,
    `   MIME: ${r.mime || "inconnu"}`,
    `   Taille: ${r.filesize ? formatFileSize(r.filesize) : "inconnue"}`,
    `   URL: ${r.url}`,
    `   Créé le: ${r.created_at}`,
    `   Modifié le: ${r.last_modified}`,
    r.schema ? `   Schéma: ${r.schema.name} (${r.schema.version || "?"})` : "",
    r.description ? `\n   Description: ${r.description.substring(0, 500)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

// ─── Organisations ───────────────────────────────────────────

export function formatOrganizationSummary(o: Organization): string {
  const badges = o.badges?.length ? o.badges.map((b) => b.kind).join(", ") : "aucun";
  return [
    `🏛️ ${o.name}`,
    `   ID: ${o.id}`,
    `   Slug: ${o.slug}`,
    `   Badges: ${badges}`,
    `   Datasets: ${o.metrics?.datasets ?? "?"}`,
    `   Membres: ${o.metrics?.members ?? o.members?.length ?? "?"}`,
    `   Page: ${o.page}`,
  ].join("\n");
}

export function formatOrganizationDetail(o: Organization): string {
  const summary = formatOrganizationSummary(o);
  const desc = o.description ? `\n\n📝 Description:\n${o.description.substring(0, 1500)}` : "";
  const members = o.members?.length
    ? "\n\n👥 Membres:\n" +
      o.members.map((m) => `  - ${m.user.first_name} ${m.user.last_name} (${m.role})`).join("\n")
    : "";
  return summary + desc + members;
}

// ─── Réutilisations ──────────────────────────────────────────

export function formatReuseSummary(r: Reuse): string {
  const producer = r.organization ? r.organization.name : r.owner ? `${r.owner.first_name} ${r.owner.last_name}` : "Inconnu";
  return [
    `♻️ ${r.title}`,
    `   ID: ${r.id}`,
    `   Type: ${r.type}`,
    `   Producteur: ${producer}`,
    `   URL: ${r.url}`,
    `   Datasets liés: ${r.datasets?.length ?? 0}`,
  ].join("\n");
}

// ─── API Tabulaire ───────────────────────────────────────────

export function formatTabularMeta(m: TabularMeta): string {
  const cols = m.columns.map((c) => `  - ${c.name} (${c.type})`).join("\n");
  return [
    `📋 Métadonnées tabulaires`,
    `   Resource ID: ${m.resource_id}`,
    `   Lignes totales: ${m.total_rows}`,
    `   Colonnes (${m.columns.length}):`,
    cols,
  ].join("\n");
}

export function formatTabularData(
  data: Record<string, unknown>[],
  meta?: { total: number; page: number; page_size: number }
): string {
  if (!data.length) return "Aucune donnée trouvée.";

  const headers = Object.keys(data[0]);
  const metaLine = meta
    ? `📊 ${meta.total} résultats (page ${meta.page}, ${meta.page_size}/page)\n\n`
    : "";

  const rows = data.map((row) =>
    headers.map((h) => `  ${h}: ${formatValue(row[h])}`).join("\n")
  );

  return metaLine + rows.join("\n---\n");
}

// ─── Geo ─────────────────────────────────────────────────────

export function formatCommune(c: Commune): string {
  return [
    `🏘️ ${c.nom}`,
    `   Code INSEE: ${c.code}`,
    `   Codes postaux: ${c.codesPostaux?.join(", ") || "?"}`,
    `   Département: ${c.codeDepartement}`,
    `   Région: ${c.codeRegion}`,
    `   Population: ${c.population?.toLocaleString("fr-FR") || "?"}`,
    c.siren ? `   SIREN: ${c.siren}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function formatDepartement(d: Departement): string {
  return `📍 ${d.code} — ${d.nom} (région ${d.codeRegion})`;
}

export function formatRegion(r: Region): string {
  return `🗺️ ${r.code} — ${r.nom}`;
}

// ─── Adresse ─────────────────────────────────────────────────

export function formatAdresseFeature(f: AdresseFeature): string {
  const p = f.properties;
  const coords = f.geometry.coordinates;
  return [
    `📍 ${p.label}`,
    `   Score: ${(p.score * 100).toFixed(0)}%`,
    `   Type: ${p.type}`,
    `   Commune: ${p.city} (${p.citycode})`,
    `   Code postal: ${p.postcode}`,
    `   Contexte: ${p.context}`,
    `   Coordonnées: ${coords[1].toFixed(6)}, ${coords[0].toFixed(6)}`,
  ].join("\n");
}

// ─── Utilitaires ─────────────────────────────────────────────

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return "—";
  if (typeof v === "string") return v.length > 200 ? v.substring(0, 200) + "…" : v;
  return String(v);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
