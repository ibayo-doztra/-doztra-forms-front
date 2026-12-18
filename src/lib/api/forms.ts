import { call, client } from "./client";

/**
 * Formulaires du créateur connecté (remplace l'ancien `forms.functions.ts`).
 *
 * Mêmes noms et mêmes formes de retour que les anciennes fonctions serveur, pour que les écrans
 * changent le moins possible : l'API renvoie du camelCase, converti ici en snake_case là où les
 * écrans lisent encore les anciennes clés (`response_count`, `updated_at`, `submitted_at`).
 */

/** Taille de page maximale acceptée par l'API pour les listes paginées. */
const MAX_PER_PAGE = 100;

/**
 * Les horodatages de l'API sont typés `string | null` (sérialisation Lucid) mais toujours remplis
 * en base. Les écrans attendent une chaîne ISO, comme avant.
 */
function iso(value: string | null | undefined): string {
  return value ?? "";
}

export async function listMyForms() {
  const { data } = await call(client.api.forms.index({}));
  return data.map((form) => ({
    id: form.id,
    title: form.title,
    description: form.description,
    status: form.status,
    response_count: form.responseCount,
    created_at: iso(form.createdAt),
    updated_at: iso(form.updatedAt),
  }));
}

export type MyFormSummary = Awaited<ReturnType<typeof listMyForms>>[number];

export async function getDashboardStats() {
  const { data } = await call(client.api.dashboard.stats({}));
  return data;
}

export async function getMyForm(id: string) {
  const { data } = await call(client.api.forms.show({ params: { id } }));
  return data;
}

export async function createForm() {
  const { data } = await call(client.api.forms.store({}));
  return data;
}

export async function createFormFromTemplate(slug: string) {
  const { data } = await call(client.api.forms.storeFromTemplate({ body: { slug } }));
  return data;
}

type SaveFormInput = Parameters<typeof client.api.forms.update>[0]["body"] & { id: string };

export async function saveForm({ id, ...body }: SaveFormInput) {
  const { data } = await call(client.api.forms.update({ params: { id }, body }));
  return data;
}

export async function setFormStatus(id: string, status: "draft" | "published") {
  const { data } = await call(client.api.forms.updateStatus({ params: { id }, body: { status } }));
  return data;
}

export async function deleteForm(id: string) {
  await call(client.api.forms.destroy({ params: { id } }));
}

/**
 * Toutes les réponses d'un formulaire, les plus récentes d'abord. L'API pagine ; l'écran des
 * réponses affiche tout d'un coup, donc toutes les pages sont chargées.
 */
export async function listResponses(formId: string) {
  const rows: Array<{ id: string; data: Record<string, unknown>; submitted_at: string }> = [];
  for (let page = 1; ; page++) {
    const { data, metadata } = await call(
      client.api.forms.responses.index({
        params: { id: formId },
        query: { page, perPage: MAX_PER_PAGE },
      }),
    );
    for (const response of data) {
      rows.push({
        id: response.id,
        data: response.data as Record<string, unknown>,
        submitted_at: iso(response.submittedAt),
      });
    }
    if (page >= metadata.lastPage) return rows;
  }
}
