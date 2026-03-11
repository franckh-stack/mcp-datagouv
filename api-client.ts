/**
 * Client API data.gouv.fr
 *
 * Couvre :
 * - API Catalogue (https://www.data.gouv.fr/api/1/)
 * - API Tabulaire (https://tabular-api.data.gouv.fr/api/)
 * - Téléchargement de preview de ressources
 */

import { getConfig } from "./config.js";
import { fetchJson, buildUrl } from "./http-client.js";

const BASE_URL = "https://www.data.gouv.fr/api/1";
const TABULAR_URL = "https://tabular-api.data.gouv.fr/api";

function catalogOpts(cacheTtl?: number) {
  const config = getConfig();
  return { cacheTtl: cacheTtl ?? config.cacheTtlDefault, rateLimiterName: "catalog", rateLimiterMax: config.catalogRateLimit };
}

function tabularOpts(cacheTtl?: number) {
  const config = getConfig();
  return { cacheTtl: cacheTtl ?? config.cacheTtlDefault, rateLimiterName: "tabular", rateLimiterMax: config.tabularRateLimit };
}

function referentialOpts() {
  return catalogOpts(getConfig().cacheTtlReferentials);
}

// ─── Types ───────────────────────────────────────────────────

export interface PaginatedResponse<T> {
  data: T[];
  page: number;
  page_size: number;
  total: number;
  next_page: string | null;
  previous_page: string | null;
}

export interface Dataset {
  id: string;
  title: string;
  slug: string;
  description: string;
  created_at: string;
  last_modified: string;
  last_update: string;
  license: string;
  frequency: string;
  tags: string[];
  organization: { id: string; name: string; slug: string } | null;
  owner: { id: string; first_name: string; last_name: string } | null;
  resources: Resource[];
  metrics: Record<string, number>;
  page: string;
  uri: string;
  temporal_coverage?: { start: string; end: string };
  spatial?: { granularity: string; zones: string[] };
  badges?: { kind: string }[];
  featured: boolean;
  archived: boolean | null;
}

export interface Resource {
  id: string;
  title: string;
  description: string;
  url: string;
  type: string;
  format: string;
  filesize: number | null;
  mime: string | null;
  checksum: { type: string; value: string } | null;
  created_at: string;
  last_modified: string;
  schema?: { name: string; url: string; version: string } | null;
  extras?: Record<string, unknown>;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  description: string;
  created_at: string;
  last_modified: string;
  url: string | null;
  logo: string | null;
  logo_thumbnail: string | null;
  badges: { kind: string }[];
  members: { user: { id: string; first_name: string; last_name: string }; role: string }[];
  metrics: Record<string, number>;
  page: string;
  uri: string;
}

export interface Reuse {
  id: string;
  title: string;
  slug: string;
  description: string;
  type: string;
  url: string;
  created_at: string;
  last_modified: string;
  organization: { id: string; name: string; slug: string } | null;
  owner: { id: string; first_name: string; last_name: string } | null;
  datasets: { id: string; title: string }[];
  metrics: Record<string, number>;
  page: string;
  featured: boolean;
}

export interface TabularMeta {
  resource_id: string;
  url: string;
  created_at: string;
  columns: { name: string; type: string }[];
  total_rows: number;
}

export interface TabularData {
  data: Record<string, unknown>[];
  links: { next?: string; prev?: string };
  meta: { total: number; page: number; page_size: number };
}

// ─── Datasets ────────────────────────────────────────────────

export async function searchDatasets(params: {
  q?: string; tag?: string; organization?: string; license?: string;
  badge?: string; featured?: boolean; sort?: string; page?: number; page_size?: number;
}): Promise<PaginatedResponse<Dataset>> {
  return fetchJson(buildUrl(BASE_URL, "/datasets/", params as Record<string, string | number | boolean | undefined>), catalogOpts());
}

export async function getDataset(idOrSlug: string): Promise<Dataset> {
  return fetchJson(buildUrl(BASE_URL, `/datasets/${encodeURIComponent(idOrSlug)}/`), catalogOpts());
}

export async function getDatasetResources(datasetId: string, params?: {
  page?: number; page_size?: number; type?: string;
}): Promise<PaginatedResponse<Resource>> {
  return fetchJson(buildUrl(BASE_URL, `/datasets/${encodeURIComponent(datasetId)}/resources/`, params as Record<string, string | number | boolean | undefined>), catalogOpts());
}

export async function getResource(datasetId: string, resourceId: string): Promise<Resource> {
  return fetchJson(buildUrl(BASE_URL, `/datasets/${encodeURIComponent(datasetId)}/resources/${encodeURIComponent(resourceId)}/`), catalogOpts());
}

// ─── Organisations ───────────────────────────────────────────

export async function searchOrganizations(params: {
  q?: string; badge?: string; sort?: string; page?: number; page_size?: number;
}): Promise<PaginatedResponse<Organization>> {
  return fetchJson(buildUrl(BASE_URL, "/organizations/", params as Record<string, string | number | boolean | undefined>), catalogOpts());
}

export async function getOrganization(idOrSlug: string): Promise<Organization> {
  return fetchJson(buildUrl(BASE_URL, `/organizations/${encodeURIComponent(idOrSlug)}/`), catalogOpts());
}

export async function getOrganizationDatasets(orgId: string, params?: {
  page?: number; page_size?: number; sort?: string;
}): Promise<PaginatedResponse<Dataset>> {
  return fetchJson(buildUrl(BASE_URL, `/organizations/${encodeURIComponent(orgId)}/datasets/`, params as Record<string, string | number | boolean | undefined>), catalogOpts());
}

// ─── Réutilisations ──────────────────────────────────────────

export async function searchReuses(params: {
  q?: string; tag?: string; organization?: string; sort?: string; page?: number; page_size?: number;
}): Promise<PaginatedResponse<Reuse>> {
  return fetchJson(buildUrl(BASE_URL, "/reuses/", params as Record<string, string | number | boolean | undefined>), catalogOpts());
}

// ─── API Tabulaire ───────────────────────────────────────────

export async function getTabularMeta(resourceId: string): Promise<TabularMeta> {
  return fetchJson(buildUrl(TABULAR_URL, `/resources/${encodeURIComponent(resourceId)}/`), tabularOpts(getConfig().cacheTtlReferentials));
}

export async function queryTabularData(resourceId: string, params?: {
  page?: number; page_size?: number; sort?: string; q?: string;
}): Promise<TabularData> {
  return fetchJson(buildUrl(TABULAR_URL, `/resources/${encodeURIComponent(resourceId)}/data/`, params as Record<string, string | number | boolean | undefined>), tabularOpts());
}

export async function queryTabularDataFiltered(
  resourceId: string, filters: Record<string, string>,
  params?: { page?: number; page_size?: number; sort?: string }
): Promise<TabularData> {
  const allParams: Record<string, string | number | boolean | undefined> = { ...params };
  for (const [col, val] of Object.entries(filters)) {
    allParams[col + "__exact"] = val;
  }
  return fetchJson(buildUrl(TABULAR_URL, `/resources/${encodeURIComponent(resourceId)}/data/`, allParams), tabularOpts());
}

// ─── Download preview ────────────────────────────────────────

export async function downloadResourcePreview(
  resourceUrl: string, maxBytes = 50000
): Promise<{ content: string; truncated: boolean; sizeBytes: number }> {
  const config = getConfig();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.httpTimeout);

  const response = await fetch(resourceUrl, {
    headers: { "User-Agent": "mcp-datagouv/2.0" },
    signal: controller.signal,
  });
  clearTimeout(timeoutId);

  if (!response.ok) throw new Error(`Download error ${response.status}: ${response.statusText}`);

  const contentLength = parseInt(response.headers.get("content-length") || "0", 10);
  const reader = response.body?.getReader();
  if (!reader) throw new Error("No response body");

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  let truncated = false;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes <= maxBytes) {
      chunks.push(value);
    } else {
      const overflow = totalBytes - maxBytes;
      const partial = value.slice(0, value.byteLength - overflow);
      if (partial.byteLength > 0) chunks.push(partial);
      truncated = true;
      reader.cancel();
      break;
    }
  }

  const content = new TextDecoder("utf-8", { fatal: false }).decode(
    Buffer.concat(chunks.map((c) => Buffer.from(c)))
  );
  return { content, truncated, sizeBytes: contentLength || totalBytes };
}

// ─── Métadonnées / Référentiels ──────────────────────────────

export async function listLicenses(): Promise<unknown[]> {
  return fetchJson(buildUrl(BASE_URL, "/datasets/licenses/"), referentialOpts());
}

export async function listFrequencies(): Promise<unknown[]> {
  return fetchJson(buildUrl(BASE_URL, "/datasets/frequencies/"), referentialOpts());
}

export async function listTags(params?: { q?: string; page?: number; page_size?: number }): Promise<PaginatedResponse<{ text: string; counts: number }>> {
  return fetchJson(buildUrl(BASE_URL, "/tags/", params as Record<string, string | number | boolean | undefined>), catalogOpts());
}
