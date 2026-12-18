import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { formSchemaSchema } from "../field-types";

// Jeu d'essai partagé avec l'API (E3-01) : chaque document doit être classé par Zod comme par
// le validateur VineJS de l'API (app/validators/form_schema.ts). Le dépôt de l'API est cloné à
// côté de celui-ci, en local comme en CI.
const FIXTURES = resolve(__dirname, "../../../../doztra-forms-api/fixtures/form-schemas");

function load(kind: "valid" | "invalid") {
  const dir = join(FIXTURES, kind);
  return readdirSync(dir)
    .filter((file) => file.endsWith(".json"))
    .map((file) => {
      const { description, schema } = JSON.parse(readFileSync(join(dir, file), "utf8")) as {
        description: string;
        schema: unknown;
      };
      return { file, description, schema };
    });
}

const valid = load("valid");
const invalid = load("invalid");

describe("jeu d'essai partagé des schémas de formulaire", () => {
  it("contient des cas des deux sortes", () => {
    expect(valid.length).toBeGreaterThan(0);
    expect(invalid.length).toBeGreaterThan(0);
  });

  it.each(valid)("accepte $file ($description)", ({ schema }) => {
    const result = formSchemaSchema.safeParse(schema);
    expect(result.error?.issues).toBeUndefined();
    expect(result.success).toBe(true);
  });

  it.each(invalid)("refuse $file ($description)", ({ schema }) => {
    expect(formSchemaSchema.safeParse(schema).success).toBe(false);
  });
});
