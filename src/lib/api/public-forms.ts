import { ApiError, call, client } from "./client";
import { visitorForwardingHeaders } from "./visitor-ip";

/**
 * Formulaire public `/f/:formId` (remplace `getPublicForm` et `submitResponse` de l'ancien
 * `forms.functions.ts`). Route sans session : appelable au rendu serveur comme dans le navigateur.
 */

/** Formulaire publié, ou `null` s'il n'existe pas ou n'est pas publié (404 de l'API). */
export async function getPublicForm(id: string) {
  try {
    const { data } = await call(
      client.api.public.forms.show({
        params: { id },
        headers: await visitorForwardingHeaders(),
      }),
    );
    return data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export type PublicForm = NonNullable<Awaited<ReturnType<typeof getPublicForm>>>;

/**
 * Délai minimal entre l'ouverture du formulaire (réception du jeton) et l'envoi : l'API traite
 * un envoi plus rapide comme un robot et l'ignore sans erreur.
 */
export const MIN_FILL_DELAY_MS = 3_000;

export type SubmitResponseInput = {
  formId: string;
  data: Record<string, unknown>;
  password?: string;
  /** Jeton reçu avec le formulaire, renvoyé tel quel (à usage unique). */
  submissionToken: string;
  /** Champ leurre : toujours vide pour un humain. */
  website: string;
};

export async function submitResponse({ formId, ...body }: SubmitResponseInput) {
  const { data } = await call(
    client.api.public.forms.responses.store({ params: { id: formId }, body }),
  );
  return data;
}

/** Attend ce qu'il reste du délai minimal depuis la réception du jeton. */
export function waitMinFillDelay(tokenReceivedAt: number, now = Date.now()): Promise<void> {
  const remaining = tokenReceivedAt + MIN_FILL_DELAY_MS - now;
  return remaining > 0
    ? new Promise((resolve) => setTimeout(resolve, remaining))
    : Promise.resolve();
}
