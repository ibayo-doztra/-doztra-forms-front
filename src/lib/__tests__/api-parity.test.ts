import { describe, expect, it } from "vitest";
// Fichiers autonomes du dépôt de l'API (sans alias `#…`), cloné à côté de celui-ci en local
// comme en CI. Seules des données sont importées, et uniquement dans les tests.
import { FORM_TEMPLATES as API_TEMPLATES } from "../../../../doztra-forms-api/app/data/form_templates";
import {
  RICH_TEXT_ALLOWED_ATTRIBUTES,
  RICH_TEXT_ALLOWED_TAGS,
  RICH_TEXT_LINK_REL,
  RICH_TEXT_LINK_TARGET,
  RICH_TEXT_URL_SCHEMES,
} from "../../../../doztra-forms-api/app/data/rich_text_policy";
import { FORM_TEMPLATES } from "../form-templates";
import { ALLOWED_ATTR, ALLOWED_TAGS, sanitizeHtml } from "../sanitize-html";

describe("parité avec l'API : modèles de formulaire", () => {
  it("mêmes modèles, dans le même ordre", () => {
    expect(API_TEMPLATES.map((t) => t.slug)).toEqual(FORM_TEMPLATES.map((t) => t.slug));
  });

  it.each(FORM_TEMPLATES.map((t) => [t.slug, t] as const))(
    "%s : même titre, même description, mêmes champs",
    (slug, template) => {
      const api = API_TEMPLATES.find((t) => t.slug === slug);
      expect(api).toEqual({
        slug,
        title: template.title,
        description: template.formDescription,
        fields: template.fields,
      });
    },
  );
});

describe("parité avec l'API : HTML riche autorisé", () => {
  it("mêmes balises et mêmes attributs", () => {
    expect([...ALLOWED_TAGS].sort()).toEqual([...RICH_TEXT_ALLOWED_TAGS].sort());
    expect([...ALLOWED_ATTR].sort()).toEqual([...RICH_TEXT_ALLOWED_ATTRIBUTES].sort());
  });

  it.each(RICH_TEXT_URL_SCHEMES.map((scheme) => [scheme]))(
    "garde un lien %s, avec les mêmes target et rel que l'API",
    (scheme) => {
      const href = scheme === "mailto" ? "mailto:contact@example.com" : `${scheme}://example.com/`;
      const html = sanitizeHtml(`<a href="${href}">lien</a>`);
      expect(html).toContain(`href="${href}"`);
      expect(html).toContain(`target="${RICH_TEXT_LINK_TARGET}"`);
      expect(html).toContain(`rel="${RICH_TEXT_LINK_REL}"`);
    },
  );

  it("retire un lien dont le schéma n'est pas dans la liste de l'API", () => {
    expect(sanitizeHtml('<a href="javascript:alert(1)">x</a>')).not.toContain("javascript:");
  });
});
