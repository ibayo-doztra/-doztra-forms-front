# CI/CD — doztra-forms (frontend)

Dépôt : https://github.com/ibayo-doztra/-doztra-forms-front — API : https://github.com/ibayo-doztra/doztra-forms-api

## Branches

Mêmes règles que l'API :

```text
feature/E6-05-forms-screens ──PR──► develop ──PR de release──► main ──► déploiement manuel
hotfix/…  ─────────────────────────────────────PR──────────────► main   (puis report sur develop)
```

| Branche                                  | Rôle                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------- |
| `main`                                   | Production. PR uniquement depuis `develop` ou `hotfix/*` (check `branch-policy`). |
| `develop`                                | Intégration, branche par défaut. Toutes les PR de travail la ciblent.             |
| `feature/<ticket>-…`, `fix/…`, `chore/…` | Une branche et une PR par ticket ; même numéro de ticket que la PR de l'API liée. |

Release : PR `develop → main` intitulée `Release AAAA-MM-JJ`, fusionnée par **merge commit**.

## Checks

| Check               | Workflow    | Contenu                                                                                                                                                                                  |
| ------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `lint`              | ci.yml      | ESLint + Prettier (`pnpm format:check`)                                                                                                                                                  |
| `typecheck`         | ci.yml      | `tsc --noEmit` (src, e2e, configs)                                                                                                                                                       |
| `tests`             | ci.yml      | `pnpm test` (Vitest, jsdom)                                                                                                                                                              |
| `e2e`               | ci.yml      | Build de production du site, API réelle (branche `develop` de doztra-forms-api) sur PostgreSQL 18, les deux servis sur une seule origine par `e2e/relay.mjs`, puis Playwright (Chromium) |
| `security`          | ci.yml      | `pnpm audit --prod --audit-level high`, gitleaks, `pnpm security:check` (règles 1, 11 et 13 du CLAUDE.md)                                                                                |
| `dependency-review` | ci.yml (PR) | Refuse une dépendance ajoutée avec une vulnérabilité `high`+                                                                                                                             |
| `codeql`            | codeql.yml  | Analyse statique `security-extended` (aussi chaque lundi)                                                                                                                                |
| `branch-policy`     | ci.yml (PR) | Sur `main` uniquement : source `develop` ou `hotfix/*`                                                                                                                                   |

Le frontend dépend des types de l'API (`"doztra-forms-api": "link:../doztra-forms-api"`, client
Tuyau) : chaque job récupère ce dépôt dans `doztra-forms/` et l'API à côté, dans
`doztra-forms-api/` (action `.github/actions/setup`, qui fait aussi `npm ci` dans l'API).

La branche de l'API utilisée par les jobs se choisit au lancement manuel (`workflow_dispatch`,
champ `api_ref`), utile quand une PR front dépend d'une PR API pas encore fusionnée.

Renommer un job casse la protection des branches : mettre à jour ce tableau et la protection
(Settings → Branches) dans le même commit.

## En local

```sh
pnpm lint && pnpm format:check && pnpm typecheck && pnpm test && pnpm security:check
pnpm exec playwright install chromium   # une fois
pnpm test:e2e                           # démarre `pnpm dev` ; l'API doit tourner sur API_URL
```

## Dépôt public

Ne sont jamais publiés (`.gitignore`) : `.env*` (sauf `.env.example`), `docs/PRD.md`,
`docs/BACKLOG.md`, le skill d'hébergement, et tout fichier décrivant le serveur de production
(adresse, chemins, Nginx, compose de production, script de déploiement).
