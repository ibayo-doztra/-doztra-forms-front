## Backend migration (in progress)

- Target backend is an AdonisJS v7 API (`backend/`, kit `api`) on self-managed PostgreSQL; no code tied to the former hosted backend or its tooling. Why: the owner is leaving that platform.
- The frontend (TanStack Start) is kept; its data layer moves to a typed API client (Tuyau) in `src/lib/api/`. Why: only the backend is being replaced, and types are shared instead of duplicated.
- The API is private and first-party only: same origin as the site (`/api` relayed to AdonisJS), cookie session, no third-party access, no bearer tokens in the browser. Why: its only client is this React-TS frontend.
- Source of truth for the migration: `CLAUDE.md` (rules), `docs/PRD.md` (requirements, API contract), `docs/BACKLOG.md` (ordered tickets), `.claude/skills/` (per-topic how-to for Claude Code). Why: keeps every agent on the same plan.
- Production runs on one Hostinger KVM 8 VPS (site, API, PostgreSQL, files) behind Nginx; mail goes through Hostinger SMTP. Keep host-specific values in config and `.env` only. Why: owner's existing server and provider.
- Security rules are mandatory and each has a test: bound SQL parameters only, user HTML sanitized on write and on render, minimal public payloads with rate limits and a honeypot on public submissions, no `request.all()` into models. Why: owner requires protection against SQL injection, XSS and scraping (`.claude/skills/security-hardening`).
- Follow SOLID and DRY: thin controllers, logic in services, one source per business or access rule. Why: owner requirement (`.claude/skills/code-quality-solid-dry`).
- Migration skills live in `.claude/skills/` only. Why: owner's explicit choice.
