# Doztra Forms — guide de travail (CLAUDE.md)

Plateforme de création de formulaires en ligne (éditeur glisser-déposer, publication, QR code,
collecte de réponses, backoffice super-admin). Interface en **français**.

Ce dépôt est en cours de **migration** : le backend Supabase / Lovable Cloud est remplacé par
une **API AdonisJS v7 + PostgreSQL**. Le frontend TanStack Start est conservé.

- Cahier des charges : `docs/PRD.md`
- Plan de travail ordonné : `docs/BACKLOG.md` (cocher les tickets au fur et à mesure)
- Savoir-faire par sujet : `.claude/skills/*/SKILL.md` (lire le skill concerné AVANT de coder)

| Skill                       | Sujet                                                           |
| --------------------------- | --------------------------------------------------------------- |
| `adonis-api-conventions`    | routes, contrôleurs, validateurs, transformers, erreurs, tests  |
| `adonis-database-lucid`     | migrations, modèles, requêtes, agrégats, transactions           |
| `adonis-auth-authorization` | session, Google, Bouncer, backoffice, audit                     |
| `adonis-mail-drive-limiter` | emails, fichiers, limites de débit                              |
| `security-hardening`        | injection SQL, XSS, CSRF, force brute, scraping, en-têtes       |
| `code-quality-solid-dry`    | SOLID, DRY, découpage en couches, revue                         |
| `frontend-api-migration`    | client typé, débranchement de Supabase et de Lovable            |
| `legacy-data-migration`     | export, import, bascule                                         |
| `hostinger-vps-deployment`  | VPS Hostinger KVM 8, Nginx, Docker, sauvegardes, SMTP Hostinger |

## Cible d'architecture

```text
/                      frontend TanStack Start (React 19, Vite, Tailwind v4) — conservé
  src/routes/          pages (file-based routing)
  src/lib/api/         client typé de l'API (remplace src/lib/*.functions.ts et src/integrations/)
../doztra-forms-api/   API AdonisJS v7 (kit "api"), Lucid ORM, PostgreSQL — dépôt séparé (PRD D1)
  app/controllers  app/models  app/validators  app/transformers  app/policies  app/services
  database/migrations  start/routes.ts  tests/
docs/                  PRD + backlog
```

Le navigateur parle uniquement à l'API, sur la **même origine** que le site (`/api/v1/...`,
relayé vers AdonisJS). Aucune requête directe à une base, à Supabase ou à un service Lovable ne
doit subsister à la fin de la migration.

L'API est **privée** : son seul client est ce frontend React/TypeScript. Elle n'est pas conçue
pour des tiers (pas de clés d'API, pas de CORS ouvert, pas de documentation publique, pas de
compatibilité à maintenir entre versions).

## Règles non négociables

1. **Zéro Supabase, zéro Lovable** dans le code final : pas de `@supabase/*`, `@lovable.dev/*`,
   `src/integrations/supabase`, `src/integrations/lovable`, variables `SUPABASE_*`, URL
   `*.lovable.app` ou `/__l5e/`. Vérification : `rg -i "supabase|lovable|__l5e" --glob '!docs/**' --glob '!.claude/**' --glob '!CLAUDE.md'` doit ne rien renvoyer.
2. **Il n'y a plus de RLS.** Toute règle d'accès auparavant portée par une policy Postgres doit
   être écrite dans l'API : filtre explicite `owner_id = auth.user.id` dans la requête ET policy
   Bouncer. Ne jamais faire `Form.find(id)` seul sur une route authentifiée.
3. **Les identifiants sont conservés.** Les `id` (UUID) des utilisateurs, formulaires et réponses
   sont repris tels quels : les liens `/f/:formId` et les QR codes déjà imprimés doivent continuer
   de fonctionner.
4. **Le mot de passe d'accès d'un formulaire ne sort jamais de l'API** vers un visiteur. Il vit
   dans `form_secrets`, jamais dans `forms.schema`. Le public ne reçoit que `passwordRequired`.
5. **Une réponse n'est insérée qu'après** contrôle serveur : formulaire publié, date de
   fermeture, mot de passe, plafond de réponses, validation des champs (visibilité conditionnelle
   comprise).
6. **Erreurs** : jamais de message SQL/driver renvoyé au client. Message générique
   `Une erreur est survenue. Veuillez réessayer.` + log serveur détaillé. Les messages métier
   restent en français.
7. **Environnements** : une base PostgreSQL par environnement (dev, test, prod). Le basculement
   par schéma (`public`/`prod`) et par en-tête `host` (`src/lib/app-env.ts`) disparaît.
8. **Audit** : toute écriture faite depuis le backoffice crée une ligne `audit_logs`.
9. **Contrat d'API d'abord** : avant de migrer un écran, l'endpoint existe, est testé (Japa) et
   figure dans le tableau de correspondance de `docs/PRD.md` §7.
10. **UI inchangée** : la migration ne modifie ni l'apparence ni les textes. Seule la couche de
    données change.
11. **API privée, même origine** : session par cookie `httpOnly` (garde `web`), jamais de jeton
    dans `localStorage` ni dans une URL ; aucune origine tierce autorisée ; écritures refusées si
    l'en-tête `Origin` n'est pas celui du site. Une route et l'écran qui l'appelle changent
    ensemble (un commit dans chaque dépôt, même numéro de ticket).
12. **Injection SQL** : constructeur Lucid ou paramètres liés uniquement ; jamais de valeur
    interpolée dans du SQL ; colonnes de tri/filtre par liste fermée ; `:id` validé en UUID.
13. **XSS** : aucun HTML utilisateur rendu hors `sanitizeHtml` ; l'API assainit aussi à
    l'écriture ; les réponses des visiteurs sont toujours du texte ; URL saisies en `http(s)`.
14. **Scraping et abus** : aucune route publique d'énumération, réponse publique minimale à clés
    figées, limites de débit sur toute route publique, champ leurre sur l'envoi d'une réponse.
15. **Jamais `request.all()`** vers un modèle : seulement la sortie d'un validateur ; `owner_id`,
    statut, rôles et permissions ne viennent pas du corps d'une route créateur.
16. **SOLID / DRY** : contrôleur fin → service → modèle ; une règle métier ou d'accès n'existe
    qu'à un seul endroit ; dépendances externes derrière un service remplaçable en test.
17. **Hébergement** : VPS Hostinger KVM 8 (site, API, base, fichiers), SMTP Hostinger. Rien de
    propre à l'hébergeur dans le code : uniquement configuration et `.env`. L'API et PostgreSQL
    n'écoutent jamais sur une adresse publique.

Détail et recettes : skills `security-hardening`, `code-quality-solid-dry`,
`hostinger-vps-deployment`. Un correctif de sécurité vient toujours avec son test.

## Commandes

Backend (`cd ../doztra-forms-api`, Node ≥ 24, npm ≥ 11) :

```sh
npm run dev                 # node ace serve --hmr  → http://localhost:3333
node ace migration:run      # applique les migrations et régénère database/schema.ts
node ace migration:rollback
node ace make:controller forms      # idem make:model, make:validator, make:transformer, make:policy, make:migration
node ace list:routes
npm test                    # node ace test (Japa)
npm run typecheck && npm run lint
```

Frontend (racine) :

```sh
pnpm install && pnpm dev   # http://localhost:8080
pnpm test                   # vitest run
pnpm typecheck && pnpm lint && pnpm format:check
pnpm security:check        # règles 1, 11, 13 (Supabase/Lovable, jetons, HTML assaini)
pnpm test:e2e               # Playwright ; démarre pnpm dev, l’API doit tourner sur API_URL
```

CI GitHub (lint, typecheck, tests, e2e, security, CodeQL) et branches : `docs/CI-CD.md`.

Base locale : `docker compose up -d postgres` (voir backlog E0).

## Conventions backend (résumé — détail dans les skills)

- Routes dans `start/routes.ts`, préfixe `/api/v1`, contrôleurs via `#generated/controllers`,
  chaque route nommée (`.as(...)`).
- Entrées validées par VineJS (`request.validateUsing(...)`), sorties par un Transformer
  (`serialize(XTransformer.transform(...))`). Ne jamais renvoyer un modèle Lucid brut.
- Contrôleurs fins ; la logique métier (soumission d'une réponse, statistiques, import) vit dans
  `app/services`.
- `database/schema.ts` est généré : ne pas l'éditer, créer une migration.
- Fichiers `snake_case.ts`, imports par alias `#models/*`, `#services/*`, etc.
- Un test fonctionnel par endpoint : cas nominal + 401 (sans session) + 404 (formulaire d'un
  autre propriétaire) + 422.

## Conventions frontend

- TanStack Router + TanStack Query conservés. Les appels passent par le client typé Tuyau de
  `src/lib/api/` (types fournis par le backend, jamais recopiés à la main) ; plus de
  `createServerFn` pour les données, plus de `fetch` direct dans un composant.
- `src/lib/field-types.ts` (schémas Zod du formulaire) reste la référence côté client ; le
  backend en porte l'équivalent VineJS dans `app/validators/form_schema.ts` du dépôt API. Toute
  évolution d'un type de champ se fait des deux côtés en même temps (même numéro de ticket).
- Confirmations : `AlertDialog` (jamais `window.confirm`). Actions secondaires : `DropdownMenu`.
- QR code masqué pour les brouillons.

## Méthode de travail

1. Prendre le premier ticket non coché de `docs/BACKLOG.md` dont les dépendances sont faites.
2. Lire le skill associé (indiqué sur le ticket).
3. Coder + tests, lancer `npm test` / `pnpm test`, typecheck.
4. Cocher le ticket, un commit par ticket (`E3-04: POST /forms/:id/responses`).
5. Une décision d'architecture nouvelle → l'ajouter à `docs/PRD.md` §5 et, si elle devient une
   règle, ici.

Documentation de référence : https://docs.adonisjs.com/introduction (index pour agents :
https://docs.adonisjs.com/llms.txt, chaque page existe en `.md`).
