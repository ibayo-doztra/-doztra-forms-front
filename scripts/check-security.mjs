// Contrôles statiques propres au frontend (job « security » de la CI).
// Usage : node scripts/check-security.mjs
// Règles (CLAUDE.md) :
//   1. aucune référence à Supabase ou Lovable dans le code ;
//  11. aucun jeton de session stocké dans le navigateur ni passé dans une URL ;
//  13. tout HTML injecté passe par sanitizeHtml.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const ROOT = process.cwd();
const SCANNED = ["src", "public", "scripts", "e2e", "vite.config.ts", "package.json", "index.html"];
const SKIP_DIRS = new Set(["node_modules", ".output", "dist", ".tanstack", ".nitro"]);
const SELF = join("scripts", "check-security.mjs");

// HTML statique généré par le code (pas de contenu utilisateur) : vérifié à la main.
const RAW_HTML_ALLOWED = new Set([join("src", "components", "ui", "chart.tsx")]);

function* walk(path) {
  let stats;
  try {
    stats = statSync(path);
  } catch {
    return;
  }
  if (stats.isDirectory()) {
    for (const entry of readdirSync(path)) {
      if (!SKIP_DIRS.has(entry)) yield* walk(join(path, entry));
    }
  } else if (/\.(m?[jt]sx?|json|html|txt)$/.test(path)) {
    yield path;
  }
}

const failures = [];
const fail = (file, line, rule, text) =>
  failures.push(`${file}:${line}  [${rule}]  ${text.trim().slice(0, 140)}`);

for (const target of SCANNED) {
  for (const abs of walk(join(ROOT, target))) {
    const file = relative(ROOT, abs);
    if (file === SELF) continue;
    const lines = readFileSync(abs, "utf8").split(/\r?\n/);
    lines.forEach((text, i) => {
      const n = i + 1;
      if (/supabase|lovable|__l5e/i.test(text)) {
        fail(file, n, "règle 1 : Supabase/Lovable", text);
      }
      if (/(local|session)Storage\.setItem\([^)]*(token|session|jwt|auth)/i.test(text)) {
        fail(file, n, "règle 11 : jeton dans le stockage du navigateur", text);
      }
      if (/[?&](access_token|token|session)=/i.test(text) && !file.startsWith(`e2e${sep}`)) {
        fail(file, n, "règle 11 : jeton dans une URL", text);
      }
      if (
        text.includes("dangerouslySetInnerHTML") &&
        !RAW_HTML_ALLOWED.has(file) &&
        !/__html:\s*sanitizeHtml\(/.test(text)
      ) {
        fail(file, n, "règle 13 : HTML non assaini", text);
      }
    });
  }
}

if (failures.length > 0) {
  console.error(`${failures.length} problème(s) de sécurité :\n`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log("Contrôles de sécurité du frontend : OK");
