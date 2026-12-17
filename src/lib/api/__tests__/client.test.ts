import { describe, expect, it } from "vitest";
import { TuyauHTTPError, TuyauNetworkError } from "@tuyau/core/client";
import { ApiError, GENERIC_ERROR_MESSAGE, NETWORK_ERROR_MESSAGE, toApiError } from "../client";

/** Fabrique une TuyauHTTPError sans requête réelle. */
function httpError(status: number, body: unknown) {
  const kyError = Object.assign(new Error(`HTTP ${status}`), {
    response: new Response(JSON.stringify(body), { status }),
    request: new Request("http://localhost/api/v1/x"),
    options: {},
  });
  return new TuyauHTTPError(kyError as never, body);
}

describe("toApiError", () => {
  it("garde le message français renvoyé par l'API", () => {
    const err = toApiError(
      httpError(400, { errors: [{ message: "Email ou mot de passe incorrect." }] }),
    );
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toBe("Email ou mot de passe incorrect.");
  });

  it("expose les erreurs de validation par champ (422)", () => {
    const err = toApiError(
      httpError(422, {
        errors: [
          {
            field: "email",
            rule: "database.unique",
            message: "Un compte existe déjà avec cet email. Connectez-vous.",
          },
        ],
      }),
    );
    expect(err.status).toBe(422);
    expect(err.code).toBe("database.unique");
    expect(err.fields).toEqual([
      {
        field: "email",
        rule: "database.unique",
        message: "Un compte existe déjà avec cet email. Connectez-vous.",
      },
    ]);
  });

  it("n'affiche jamais le détail d'une erreur serveur (5xx)", () => {
    const err = toApiError(
      httpError(500, { errors: [{ message: "relation users does not exist" }] }),
    );
    expect(err.message).toBe(GENERIC_ERROR_MESSAGE);
  });

  it("traduit une coupure réseau", () => {
    const err = toApiError(new TuyauNetworkError(new TypeError("Failed to fetch")));
    expect(err.status).toBe(0);
    expect(err.message).toBe(NETWORK_ERROR_MESSAGE);
  });

  it("traite une erreur inconnue comme une erreur générique", () => {
    expect(toApiError(new Error("boom")).message).toBe(GENERIC_ERROR_MESSAGE);
  });
});
