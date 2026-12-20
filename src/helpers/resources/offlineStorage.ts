import { Directory, File, Paths } from "expo-file-system";
import { getResourceAssetUrl } from "../api/resources/resources";
import { ResourceAsset, ResourceDetail } from "../../types/resources/Resource";

// Stockage hors ligne d'une ressource : Paths.document/resources/<id>/resource.json (le
// ResourceDetail complet) + <assetId>.jpg|png pour chaque image. Le dossier resources/ est la
// seule source de vérité de « ce qui est hors ligne » — pas de liste dupliquée dans le store
// zustand, qui pourrait diverger des fichiers réels (voir la spec Ressources).
const RESOURCES_ROOT = "resources";
const MANIFEST_NAME = "resource.json";

const getResourceDirectory = (resourceId: string): Directory => new Directory(Paths.document, RESOURCES_ROOT, resourceId);

const getManifestFile = (resourceId: string): File => new File(getResourceDirectory(resourceId), MANIFEST_NAME);

const getAssetExtension = (contentType: ResourceAsset["contentType"]): "jpg" | "png" =>
  contentType === "image/png" ? "png" : "jpg";

const getAssetFile = (resourceId: string, assetId: string, contentType: ResourceAsset["contentType"]): File =>
  new File(getResourceDirectory(resourceId), `${assetId}.${getAssetExtension(contentType)}`);

export const isResourceDownloaded = (resourceId: string): boolean => getManifestFile(resourceId).exists;

export const getLocalResourceDetail = (resourceId: string): ResourceDetail | null => {
  const manifest = getManifestFile(resourceId);
  if (!manifest.exists) return null;

  try {
    return JSON.parse(manifest.textSync()) as ResourceDetail;
  } catch (error) {
    console.log(`[offlineStorage] Manifeste illisible pour ${resourceId}:`, error);
    return null;
  }
};

// resource.json n'est écrit qu'une fois toutes les images en place (voir downloadResource) : sa
// présence seule garantit que l'id est bien téléchargé, pas besoin de vérifier chaque asset ici.
export const listDownloadedResourceIds = (): string[] => {
  const root = new Directory(Paths.document, RESOURCES_ROOT);
  if (!root.exists) return [];

  return root
    .list()
    .filter((entry): entry is Directory => entry instanceof Directory)
    .map((dir) => dir.name)
    .filter((id) => getManifestFile(id).exists);
};

export const listDownloadedResources = (): ResourceDetail[] =>
  listDownloadedResourceIds()
    .map(getLocalResourceDetail)
    .filter((detail): detail is ResourceDetail => detail !== null);

// Source locale si elle existe, sinon l'URL distante (même règle pour une image de contenu ou une
// couverture) — voir le rendu markdown et les cartes de catégorie/ressource.
export const getResourceAssetSource = (
  resourceId: string,
  assetId: string,
  contentType: ResourceAsset["contentType"]
): string => {
  const file = getAssetFile(resourceId, assetId, contentType);
  return file.exists ? file.uri : getResourceAssetUrl(assetId);
};

// Images d'abord, resource.json en dernier : un téléchargement interrompu ne laisse donc jamais
// une copie à moitié lisible (sa seule présence suffit à dire "complète", voir isResourceDownloaded).
// Ne retélécharge que les assets absents : une image Cosmos ne change jamais, seul son id change
// si elle est remplacée — utilisé aussi bien pour le premier téléchargement que pour la mise à
// jour d'une révision plus récente (voir syncResourceIfStale).
export const downloadResource = async (detail: ResourceDetail, onProgress?: (fraction: number) => void): Promise<void> => {
  const directory = getResourceDirectory(detail.id);
  if (!directory.exists) directory.create({ intermediates: true });

  const assetsToDownload = detail.assets.filter((asset) => !getAssetFile(detail.id, asset.id, asset.contentType).exists);
  const totalBytes = assetsToDownload.reduce((sum, asset) => sum + asset.size, 0) || 1;
  let totalBytesWritten = 0;

  for (const asset of assetsToDownload) {
    const destination = getAssetFile(detail.id, asset.id, asset.contentType);
    const tmpFile = new File(directory, `${destination.name}.tmp`);
    if (tmpFile.exists) tmpFile.delete();

    let assetBytesWritten = 0;
    const task = File.createDownloadTask(getResourceAssetUrl(asset.id), tmpFile, {
      onProgress: ({ bytesWritten }) => {
        totalBytesWritten += bytesWritten - assetBytesWritten;
        assetBytesWritten = bytesWritten;
        onProgress?.(Math.min(totalBytesWritten / totalBytes, 1));
      },
    });

    const downloadedFile = await task.downloadAsync();
    if (!downloadedFile) throw new Error(`Téléchargement interrompu pour l'image ${asset.id}`);
    downloadedFile.moveSync(destination, { overwrite: true });
  }

  const manifest = getManifestFile(detail.id);
  if (manifest.exists) manifest.delete();
  manifest.create({ intermediates: true, overwrite: true });
  manifest.write(JSON.stringify(detail));

  onProgress?.(1);
};

// Révision plus récente OU langue différente de celle de la copie locale (ex: l'app a changé de
// langue depuis le dernier téléchargement, spec Ressources § 4) : retélécharge le JSON (via
// downloadResource, qui ne retélécharge que les assets manquants — les images communes aux deux
// langues restent sur place) et supprime les fichiers dont l'id a disparu de la nouvelle liste.
export const syncResourceIfStale = async (remote: ResourceDetail): Promise<void> => {
  const local = getLocalResourceDetail(remote.id);
  const isStale = local && (remote.revision > local.revision || remote.language !== local.language);
  if (!local || !isStale) return;

  const remoteAssetIds = new Set(remote.assets.map((asset) => asset.id));
  const directory = getResourceDirectory(remote.id);
  for (const entry of directory.list()) {
    if (!(entry instanceof File) || entry.name === MANIFEST_NAME) continue;
    const assetId = entry.name.replace(/\.(jpg|png)$/, "");
    if (!remoteAssetIds.has(assetId)) entry.delete();
  }

  await downloadResource(remote);
};

export const removeDownloadedResource = (resourceId: string): void => {
  const directory = getResourceDirectory(resourceId);
  if (directory.exists) directory.delete();
};
