/**
 * Client pour l'API Découpage Administratif
 * https://geo.api.gouv.fr/
 *
 * Communes, départements, régions de France.
 */

import { fetchJson, buildUrl } from "./http-client.js";
import { getConfig } from "./config.js";

const GEO_URL = "https://geo.api.gouv.fr";

function geoOpts(cacheTtl?: number) {
  const config = getConfig();
  return {
    cacheTtl: cacheTtl ?? config.cacheTtlReferentials, // Les données géo changent rarement
    rateLimiterName: "geo",
    rateLimiterMax: 30,
  };
}

// ─── Types ───────────────────────────────────────────────────

export interface Commune {
  nom: string;
  code: string;
  codesPostaux: string[];
  codeDepartement: string;
  codeRegion: string;
  population: number;
  siren?: string;
  _score?: number;
}

export interface Departement {
  nom: string;
  code: string;
  codeRegion: string;
}

export interface Region {
  nom: string;
  code: string;
}

// ─── Communes ────────────────────────────────────────────────

export async function searchCommunes(params: {
  nom?: string;
  code?: string;
  codePostal?: string;
  codeDepartement?: string;
  codeRegion?: string;
  lat?: number;
  lon?: number;
  fields?: string;
  limit?: number;
}): Promise<Commune[]> {
  const queryParams: Record<string, string | number | boolean | undefined> = {};
  if (params.nom) queryParams.nom = params.nom;
  if (params.code) queryParams.code = params.code;
  if (params.codePostal) queryParams.codePostal = params.codePostal;
  if (params.codeDepartement) queryParams.codeDepartement = params.codeDepartement;
  if (params.codeRegion) queryParams.codeRegion = params.codeRegion;
  if (params.lat !== undefined) queryParams.lat = params.lat;
  if (params.lon !== undefined) queryParams.lon = params.lon;
  if (params.fields) queryParams.fields = params.fields;
  if (params.limit) queryParams.limit = params.limit;

  const url = buildUrl(GEO_URL, "/communes", queryParams);
  return fetchJson<Commune[]>(url, geoOpts());
}

export async function getCommune(code: string): Promise<Commune> {
  return fetchJson<Commune>(
    buildUrl(GEO_URL, `/communes/${encodeURIComponent(code)}`, {
      fields: "nom,code,codesPostaux,codeDepartement,codeRegion,population,siren",
    }),
    geoOpts()
  );
}

// ─── Départements ────────────────────────────────────────────

export async function listDepartements(params?: {
  codeRegion?: string;
}): Promise<Departement[]> {
  return fetchJson<Departement[]>(
    buildUrl(GEO_URL, "/departements", params as Record<string, string | number | boolean | undefined>),
    geoOpts()
  );
}

export async function getDepartement(code: string): Promise<Departement> {
  return fetchJson<Departement>(
    buildUrl(GEO_URL, `/departements/${encodeURIComponent(code)}`),
    geoOpts()
  );
}

export async function getDepartementCommunes(code: string, params?: {
  fields?: string;
  limit?: number;
}): Promise<Commune[]> {
  return fetchJson<Commune[]>(
    buildUrl(GEO_URL, `/departements/${encodeURIComponent(code)}/communes`, params as Record<string, string | number | boolean | undefined>),
    geoOpts()
  );
}

// ─── Régions ─────────────────────────────────────────────────

export async function listRegions(): Promise<Region[]> {
  return fetchJson<Region[]>(buildUrl(GEO_URL, "/regions"), geoOpts());
}

export async function getRegion(code: string): Promise<Region> {
  return fetchJson<Region>(
    buildUrl(GEO_URL, `/regions/${encodeURIComponent(code)}`),
    geoOpts()
  );
}

export async function getRegionDepartements(code: string): Promise<Departement[]> {
  return fetchJson<Departement[]>(
    buildUrl(GEO_URL, `/regions/${encodeURIComponent(code)}/departements`),
    geoOpts()
  );
}
