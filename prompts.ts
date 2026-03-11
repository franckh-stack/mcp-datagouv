/**
 * MCP Prompts — Templates prédéfinis pour guider les workflows
 *
 * Ces prompts aident Claude à suivre un workflow structuré
 * pour des tâches courantes sur data.gouv.fr.
 */

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

export function registerPrompts(server: McpServer): void {

  server.prompt(
    "analyse_dataset",
    "Workflow guidé pour analyser un jeu de données data.gouv.fr : recherche → sélection → inspection des ressources → requête tabulaire → synthèse.",
    { sujet: z.string().describe("Sujet ou thématique du dataset à analyser") },
    ({ sujet }) => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Je souhaite analyser des données ouvertes sur le sujet : "${sujet}".

Suis ce workflow étape par étape :

1. **Recherche** : Utilise \`search_datasets\` pour trouver les jeux de données pertinents sur "${sujet}". Présente les 5 meilleurs résultats avec leur titre, producteur et description courte.

2. **Sélection** : Recommande le dataset le plus pertinent et explique pourquoi.

3. **Inspection** : Utilise \`get_dataset\` pour obtenir les détails complets, puis \`list_dataset_resources\` pour lister les fichiers disponibles. Identifie les ressources CSV/JSON exploitables.

4. **Métadonnées tabulaires** : Utilise \`get_tabular_meta\` sur la ressource principale pour comprendre la structure (colonnes, types, volume).

5. **Aperçu des données** : Utilise \`query_tabular_data\` pour afficher les premières lignes.

6. **Statistiques** : Utilise \`aggregate_tabular_data\` pour calculer des statistiques descriptives pertinentes.

7. **Synthèse** : Rédige un résumé structuré incluant :
   - Source et producteur des données
   - Période couverte et fréquence de MAJ
   - Structure et volume des données
   - Statistiques clés
   - Limites identifiées
   - Suggestions d'analyses complémentaires`,
        },
      }],
    })
  );

  server.prompt(
    "explorer_organisation",
    "Explorer en profondeur une organisation sur data.gouv.fr : présentation, datasets, thématiques couvertes.",
    { organisation: z.string().describe("Nom ou slug de l'organisation") },
    ({ organisation }) => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Je veux tout savoir sur l'organisation "${organisation}" sur data.gouv.fr.

1. Utilise \`search_organizations\` pour la trouver, puis \`get_organization\` pour ses détails complets.

2. Utilise \`list_organization_datasets\` pour lister ses jeux de données (trie par popularité).

3. Présente :
   - La mission de l'organisation
   - Le nombre et la diversité des datasets publiés
   - Les thématiques principales couvertes
   - Les datasets les plus populaires (par vues/réutilisations)
   - La fréquence de publication et de mise à jour
   - Les licences utilisées`,
        },
      }],
    })
  );

  server.prompt(
    "trouver_donnees_territoire",
    "Trouver des données ouvertes sur un territoire spécifique (commune, département, région).",
    {
      territoire: z.string().describe("Nom du territoire (ex: Lyon, Hauts-de-France, Gironde)"),
      thematique: z.string().optional().describe("Thématique optionnelle (ex: transport, santé, environnement)"),
    },
    ({ territoire, thematique }) => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Je cherche des données ouvertes sur le territoire "${territoire}"${thematique ? ` dans le domaine "${thematique}"` : ""}.

1. **Identifier le territoire** : Utilise \`search_communes\` ou \`list_departements\`/\`list_regions\` pour identifier précisément le territoire et obtenir les codes administratifs.

2. **Rechercher les datasets** : Utilise \`search_datasets\` avec le nom du territoire et${thematique ? ` le tag "${thematique}" et` : ""} les codes identifiés.

3. **Chercher l'organisation locale** : Utilise \`search_organizations\` pour trouver la collectivité (mairie, conseil départemental, conseil régional) et ses publications.

4. **Synthèse** : Présente les données disponibles par thématique, avec les liens directs et les formats disponibles.`,
        },
      }],
    })
  );

  server.prompt(
    "comparer_datasets",
    "Comparer deux jeux de données data.gouv.fr sur le même sujet.",
    {
      dataset1: z.string().describe("ID ou slug du premier dataset"),
      dataset2: z.string().describe("ID ou slug du second dataset"),
    },
    ({ dataset1, dataset2 }) => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Compare les deux jeux de données suivants :
- Dataset 1 : ${dataset1}
- Dataset 2 : ${dataset2}

1. Utilise \`get_dataset\` sur chacun pour obtenir les détails complets.

2. Utilise \`get_tabular_meta\` sur les ressources principales de chacun.

3. Compare :
   - Producteur et crédibilité
   - Couverture temporelle et géographique
   - Fréquence de mise à jour
   - Structure des données (colonnes, granularité)
   - Volume et complétude
   - Licence et conditions de réutilisation
   - Nombre de réutilisations (indicateur de qualité)

4. Recommandation : lequel est le plus adapté et pourquoi ?`,
        },
      }],
    })
  );

  server.prompt(
    "geocoder_adresses",
    "Géocoder une liste d'adresses françaises pour obtenir leurs coordonnées GPS.",
    {
      adresses: z.string().describe("Liste d'adresses séparées par des retours à la ligne"),
    },
    ({ adresses }) => ({
      messages: [{
        role: "user",
        content: {
          type: "text",
          text: `Géocode les adresses suivantes en utilisant l'outil \`geocode_address\` pour chacune :

${adresses}

Pour chaque adresse, indique :
- L'adresse normalisée trouvée
- Le score de confiance
- Les coordonnées GPS (latitude, longitude)
- La commune et le code postal

Présente les résultats dans un tableau récapitulatif.`,
        },
      }],
    })
  );
}
