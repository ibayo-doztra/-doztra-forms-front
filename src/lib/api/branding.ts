import { ApiError } from "./client";

export type BrandingKind = "logo" | "background";

export type BrandingUpload = { url: string; path: string };

/**
 * Logo et image d'arrière-plan d'un formulaire.
 *
 * Les routes `POST|DELETE /forms/:id/branding/:kind` (backlog E3-06) n'existent pas encore dans
 * le registre de l'API : tant qu'elles manquent, ces fonctions refusent proprement au lieu
 * d'appeler l'ancien stockage. À brancher sur le client Tuyau avec E6-06, sans changer leur
 * signature (l'API calcule le chemin et renvoie l'URL d'affichage).
 */
const NOT_AVAILABLE = "L'envoi d'images n'est pas encore disponible. Réessayez plus tard.";

export async function uploadBranding(
  _formId: string,
  _kind: BrandingKind,
  _file: File,
): Promise<BrandingUpload> {
  throw new ApiError(503, NOT_AVAILABLE);
}

export async function removeBranding(_formId: string, _kind: BrandingKind): Promise<void> {
  throw new ApiError(503, NOT_AVAILABLE);
}
