import { createTuyau, TuyauHTTPError, TuyauNetworkError } from "@tuyau/core/client";
import { registry } from "doztra-forms-api/registry";

/**
 * Client typé de l'API AdonisJS (Tuyau). Types et routes viennent du registre généré par le
 * backend : ne jamais recopier un type d'API à la main.
 *
 * - Navigateur : même origine (`/api/v1/...`), le cookie de session httpOnly part tout seul.
 * - Rendu serveur : adresse interne `API_URL`, sans cookie (routes publiques uniquement).
 */
export const client = createTuyau({
  baseUrl:
    typeof window === "undefined"
      ? (process.env.API_URL ?? "http://localhost:3333")
      : window.location.origin,
  registry,
  headers: { Accept: "application/json" },
  credentials: "same-origin",
  retry: 0,
});

export const GENERIC_ERROR_MESSAGE = "Une erreur est survenue. Veuillez réessayer.";
export const NETWORK_ERROR_MESSAGE =
  "Connexion au serveur impossible. Vérifiez votre connexion et réessayez.";

export type ApiFieldError = { field: string; message: string; rule?: string };

/** Erreur d'API normalisée, avec un message français affichable tel quel. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly fields: ApiFieldError[] = [],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type ErrorBody = {
  errors?: Array<{ message?: string; field?: string; rule?: string; code?: string }>;
  code?: string;
  message?: string;
};

/** Convertit une erreur Tuyau (ou inconnue) en ApiError. */
export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof TuyauNetworkError) return new ApiError(0, NETWORK_ERROR_MESSAGE);
  if (error instanceof TuyauHTTPError) {
    const status = error.status ?? 500;
    const body = (error.response ?? {}) as ErrorBody;
    const first = body.errors?.[0];
    const fields = (body.errors ?? [])
      .filter((e): e is ApiFieldError => typeof e.field === "string" && !!e.message)
      .map(({ field, message, rule }) => ({ field, message, rule }));
    const message =
      status >= 500 ? GENERIC_ERROR_MESSAGE : (first?.message ?? GENERIC_ERROR_MESSAGE);
    return new ApiError(status, message, first?.code ?? first?.rule ?? body.code, fields);
  }
  return new ApiError(500, GENERIC_ERROR_MESSAGE);
}

/** Exécute un appel d'API et rejette toujours une ApiError. */
export async function call<T>(request: PromiseLike<T>): Promise<T> {
  try {
    return await request;
  } catch (error) {
    throw toApiError(error);
  }
}
