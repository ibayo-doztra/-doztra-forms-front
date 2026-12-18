import { call, client } from "./client";

/**
 * Backoffice (remplace l'ancien `backoffice.functions.ts`). Mêmes noms et mêmes clés qu'avant
 * pour les écrans : l'API renvoie du camelCase et pagine ; la conversion et le chargement des
 * pages se font ici. Chaque route est protégée côté API par le rôle et la permission requis.
 */

const MAX_PER_PAGE = 100;

/** Les écrans affichaient au plus les 500 dernières réponses : même plafond. */
const MAX_RESPONSES = 500;

/** Horodatages typés `string | null` par l'API mais toujours remplis en base. */
function iso(value: string | null | undefined): string {
  return value ?? "";
}

type Page<T> = { data: T[]; metadata: { lastPage: number } };

/** Charge les pages d'une liste jusqu'à la dernière, ou jusqu'à `limit` éléments. */
async function collectPages<T>(
  fetchPage: (page: number) => Promise<Page<T>>,
  limit = Number.POSITIVE_INFINITY,
): Promise<T[]> {
  const rows: T[] = [];
  for (let page = 1; rows.length < limit; page++) {
    const { data, metadata } = await fetchPage(page);
    rows.push(...data);
    if (page >= metadata.lastPage) break;
  }
  return rows.slice(0, limit);
}

// --- Contexte et statistiques ----------------------------------------------------------------

export async function getBackofficeContext() {
  const { data } = await call(client.api.backoffice.context({}));
  return data;
}

export async function getPlatformStats() {
  const [{ data: stats }, context] = await Promise.all([
    call(client.api.backoffice.stats({})),
    getBackofficeContext(),
  ]);
  // L'écran affichait le schéma de base (`public`/`prod`) ; il n'existe plus : une base par
  // environnement, celui de l'API appelée.
  return { ...stats, schema: context.env };
}

// --- Comptes ---------------------------------------------------------------------------------

/** Clés de permission de l'écran (`users_read`) ↔ clés de l'API (`usersRead`). */
const SECTIONS = ["users", "forms", "responses", "audit", "stats"] as const;
const LEVELS = ["read", "write", "delete"] as const;

function apiPermissionKey(section: string, level: string) {
  return `${section}${level[0].toUpperCase()}${level.slice(1)}`;
}

function toScreenPermissions(permissions: Record<string, boolean> | null) {
  if (!permissions) return null;
  const out: Record<string, boolean> = {};
  for (const s of SECTIONS)
    for (const l of LEVELS) out[`${s}_${l}`] = !!permissions[apiPermissionKey(s, l)];
  return out;
}

type ApiPermissions = Parameters<
  typeof client.api.backoffice.users.permissions.update
>[0]["body"]["permissions"];

/** Matrice complète des 15 permissions, exigée par l'API ; une clé absente vaut `false`. */
function toApiPermissions(permissions: Record<string, boolean>): ApiPermissions {
  const out: Record<string, boolean> = {};
  for (const s of SECTIONS)
    for (const l of LEVELS) out[apiPermissionKey(s, l)] = !!permissions[`${s}_${l}`];
  return out as ApiPermissions;
}

export async function listAllUsers() {
  const rows = await collectPages((page) =>
    call(client.api.backoffice.users.index({ query: { page, perPage: MAX_PER_PAGE } })),
  );
  return rows.map((user) => ({
    id: user.id,
    email: user.email,
    full_name: user.fullName,
    roles: user.roles,
    created_at: iso(user.createdAt),
    last_sign_in_at: user.lastSignInAt,
    permissions: toScreenPermissions(user.permissions),
  }));
}

export async function setUserRole({
  userId,
  role,
  grant,
}: {
  userId: string;
  role: "superadmin" | "backoffice";
  grant: boolean;
}) {
  const request = { params: { id: userId, role } };
  const { data } = await call(
    grant
      ? client.api.backoffice.users.roles.grant(request)
      : client.api.backoffice.users.roles.revoke(request),
  );
  return data;
}

export async function setBackofficePermissions({
  userId,
  permissions,
}: {
  userId: string;
  permissions: Record<string, boolean>;
}) {
  const { data } = await call(
    client.api.backoffice.users.permissions.update({
      params: { id: userId },
      body: { permissions: toApiPermissions(permissions) },
    }),
  );
  return data;
}

export async function deleteUser(userId: string) {
  await call(client.api.backoffice.users.destroy({ params: { id: userId } }));
}

// --- Formulaires -----------------------------------------------------------------------------

export async function listAllForms() {
  const rows = await collectPages((page) =>
    call(client.api.backoffice.forms.index({ query: { page, perPage: MAX_PER_PAGE } })),
  );
  return rows.map((form) => ({
    id: form.id,
    title: form.title,
    status: form.status,
    owner_id: form.ownerId,
    owner_email: form.ownerEmail,
    response_count: form.responseCount,
    created_at: iso(form.createdAt),
    updated_at: iso(form.updatedAt),
  }));
}

export async function setAnyFormStatus({
  id,
  status,
}: {
  id: string;
  status: "draft" | "published";
}) {
  const { data } = await call(
    client.api.backoffice.forms.updateStatus({ params: { id }, body: { status } }),
  );
  return data;
}

export async function deleteAnyForm(id: string) {
  await call(client.api.backoffice.forms.destroy({ params: { id } }));
}

// --- Réponses --------------------------------------------------------------------------------

/** Les 500 réponses les plus récentes, tous formulaires confondus. */
export async function listAllResponses() {
  const rows = await collectPages(
    (page) =>
      call(client.api.backoffice.responses.index({ query: { page, perPage: MAX_PER_PAGE } })),
    MAX_RESPONSES,
  );
  return rows.map((response) => ({
    id: response.id,
    form_id: response.formId,
    data: response.data as Record<string, unknown>,
    submitted_at: iso(response.submittedAt),
  }));
}

export async function deleteResponse(id: string) {
  await call(client.api.backoffice.responses.destroy({ params: { id } }));
}

// --- Journal d'audit -------------------------------------------------------------------------

export async function listAuditLogs({ limit }: { limit: number }) {
  const { data } = await call(client.api.backoffice.auditLogs.index({ query: { limit } }));
  return data.map((log) => ({
    id: log.id,
    created_at: iso(log.createdAt),
    actor_id: log.actorId,
    actor_email: log.actorEmail,
    action: log.action,
    target_type: log.targetType,
    target_id: log.targetId,
    metadata: log.metadata,
    env: log.env,
  }));
}
