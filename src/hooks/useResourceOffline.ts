import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ResourceFetchError } from "../helpers/api/resources/resources";
import {
  downloadResource,
  getLocalResourceDetail,
  isResourceDownloaded,
  listDownloadedResources,
  removeDownloadedResource,
  syncResourceIfStale,
} from "../helpers/resources/offlineStorage";
import { ResourceDetail } from "../types/resources/Resource";
import { useResource } from "./useResources";

// Le dossier resources/ est la seule source de vérité (voir offlineStorage.ts) : pas d'écoute
// réactive dessus, donc on relit la liste à chaque retour sur l'écran (ex: après avoir téléchargé
// ou supprimé une ressource depuis sa page de détail).
export const useDownloadedResources = (): ResourceDetail[] => {
  const [resources, setResources] = useState<ResourceDetail[]>(() => listDownloadedResources());

  useFocusEffect(
    useCallback(() => {
      setResources(listDownloadedResources());
    }, [])
  );

  return resources;
};

export interface UseResourceOfflineResult {
  // Copie distante si la requête a réussi, sinon la copie locale (hors ligne, ou l'API a échoué
  // pour une autre raison que la suppression de la ressource) — jamais de faux contenu affiché.
  resource: ResourceDetail | null;
  isLoading: boolean;
  isDownloaded: boolean;
  downloading: boolean;
  downloadProgress: number;
  // 404 reçu pour une ressource gardée hors ligne : la copie locale vient d'être supprimée
  // automatiquement, l'écran doit informer l'utilisateur que l'équipe a retiré ce contenu.
  removedByTeam: boolean;
  download: () => Promise<void>;
  remove: () => void;
}

// Combine la requête react-query (src/hooks/useResources.ts) et le stockage hors ligne (voir
// src/helpers/resources/offlineStorage.ts) : synchronise automatiquement une copie locale périmée
// quand une révision plus récente arrive, et supprime la copie si l'API répond 404 (contenu
// retiré côté Cosmos) tout en le signalant à l'écran appelant.
export const useResourceOffline = (id: string): UseResourceOfflineResult => {
  const query = useResource(id);
  const [isDownloaded, setIsDownloaded] = useState(() => isResourceDownloaded(id));
  const [localResource, setLocalResource] = useState<ResourceDetail | null>(() => getLocalResourceDetail(id));
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [removedByTeam, setRemovedByTeam] = useState(false);

  useEffect(() => {
    if (!query.data || !isResourceDownloaded(id)) return;

    syncResourceIfStale(query.data)
      .then(() => setLocalResource(getLocalResourceDetail(id)))
      .catch((error) => console.log(`[useResourceOffline] Échec de la synchronisation hors ligne pour ${id}:`, error));
  }, [query.data, id]);

  useEffect(() => {
    if (!(query.error instanceof ResourceFetchError) || query.error.status !== 404) return;
    if (!isResourceDownloaded(id)) return;

    removeDownloadedResource(id);
    setIsDownloaded(false);
    setLocalResource(null);
    setRemovedByTeam(true);
  }, [query.error, id]);

  const download = useCallback(async () => {
    if (!query.data) return;

    setDownloading(true);
    setDownloadProgress(0);
    try {
      await downloadResource(query.data, setDownloadProgress);
      setIsDownloaded(true);
      setLocalResource(query.data);
    } catch (error) {
      console.log(`[useResourceOffline] Échec du téléchargement pour ${id}:`, error);
    } finally {
      setDownloading(false);
    }
  }, [query.data, id]);

  const remove = useCallback(() => {
    removeDownloadedResource(id);
    setIsDownloaded(false);
    setLocalResource(null);
  }, [id]);

  return {
    resource: query.data ?? localResource,
    isLoading: query.isLoading && !localResource,
    isDownloaded,
    downloading,
    downloadProgress,
    removedByTeam,
    download,
    remove,
  };
};
