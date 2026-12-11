import { getObjectById } from "../../api/catalog/objects";
import type { CatalogObjectDetail, CatalogObjectSummary } from "../../../types/catalog/CatalogObject";

// Même schéma que tonightPicks.ts (getTonightPicks) : la fiche complète (CatalogObjectDetail) n'est
// récupérée que pour un sous-ensemble plafonné des candidats les plus brillants — /v3/objects/:id
// par objet serait trop coûteux sur les 300 résumés que peut renvoyer queryCandidateSummaries.
// Paramétrable ici (contrairement à tonightPicks, plafonné en dur à 20) : le planificateur a besoin
// de retenir plus de candidats pour pouvoir en écarter certains ensuite (champ trop grand, lune...).
export const resolveCandidateDetails = async (summaries: CatalogObjectSummary[], detailFetchCap: number = 60): Promise<CatalogObjectDetail[]> => {
  const brightest = [...summaries]
    .sort((a, b) => (a.magnitude ?? Infinity) - (b.magnitude ?? Infinity))
    .slice(0, detailFetchCap);

  const details = await Promise.all(brightest.map((summary) => getObjectById(summary.id)));
  return details.filter((detail): detail is CatalogObjectDetail => detail !== null);
};
