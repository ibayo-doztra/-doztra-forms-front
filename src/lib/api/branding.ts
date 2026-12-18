import { call, client } from "./client";

export type BrandingKind = "logo" | "background";

export type BrandingUpload = { url: string; path: string };

/**
 * Logo et image d'arrière-plan d'un formulaire (`POST|DELETE /forms/:id/branding/:kind`).
 *
 * L'API vérifie le type réel du fichier et sa taille, enregistre l'image et renvoie son chemin
 * et son URL d'affichage (`/uploads/…`, même origine que le site).
 */
export async function uploadBranding(
  formId: string,
  kind: BrandingKind,
  file: File,
): Promise<BrandingUpload> {
  const { data } = await call(
    client.api.forms.branding.store({ params: { id: formId, kind }, body: { file } }),
  );
  return { url: data.url, path: data.path };
}

export async function removeBranding(formId: string, kind: BrandingKind): Promise<void> {
  await call(client.api.forms.branding.destroy({ params: { id: formId, kind } }));
}
