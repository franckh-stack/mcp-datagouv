/**
 * Client pour l'API Adresse
 * https://api-adresse.data.gouv.fr/
 *
 * Géocodage, recherche d'adresses, reverse geocoding.
 */

import { fetchJson, buildUrl } from "./http-client.js";

const ADRESSE_URL = "https://api-adresse.data.gouv.fr";

function adresseOpts() {
  return {
    cacheTtl: 10 * 60 * 1000, // 10 min
    rateLimiterName: "adresse",
    rateLimiterMax: 40,
  };
}

// ─── Types ───────────────────────────────────────────────────

export interface AdresseFeature {
  type: "Feature";
  geometry: {
    type: "Point";
    coordinates: [number, number]; // [lon, lat]
  };
  properties: {
    label: string;
    score: number;
    housenumber?: string;
    id: string;
    name: string;
    postcode: string;
    citycode: string;
    city: string;
    district?: string;
    context: string;
    type: "housenumber" | "street" | "locality" | "municipality";
    importance: number;
    street?: string;
    x: number;
    y: number;
  };
}

export interface AdresseResponse {
  type: "FeatureCollection";
  version: string;
  features: AdresseFeature[];
  attribution: string;
  licence: string;
  query: string;
  limit: number;
}

// ─── Recherche (géocodage) ───────────────────────────────────

export async function searchAdresse(params: {
  q: string;
  limit?: number;
  type?: "housenumber" | "street" | "locality" | "municipality";
  postcode?: string;
  citycode?: string;
  lat?: number;
  lon?: number;
}): Promise<AdresseResponse> {
  const url = buildUrl(ADRESSE_URL, "/search/", params as Record<string, string | number | boolean | undefined>);
  return fetchJson<AdresseResponse>(url, adresseOpts());
}

// ─── Reverse geocoding ──────────────────────────────────────

export async function reverseGeocode(params: {
  lat: number;
  lon: number;
  type?: "housenumber" | "street" | "locality" | "municipality";
}): Promise<AdresseResponse> {
  const url = buildUrl(ADRESSE_URL, "/reverse/", params as Record<string, string | number | boolean | undefined>);
  return fetchJson<AdresseResponse>(url, adresseOpts());
}
