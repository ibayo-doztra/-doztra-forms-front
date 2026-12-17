import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Sparkles,
  QrCode,
  BarChart3,
  GitBranch,
  Check,
  Zap,
  ArrowRight,
  ClipboardList,
  Loader2,
  Eye,
} from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { DoztraLogo } from "@/components/layout/DoztraLogo";
import doztraLogo from "@/assets/doztra-logo.png";
import { supabase } from "@/integrations/supabase/client";
import { createForm } from "@/lib/forms.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Doztra Forms — Créez des formulaires modernes" },
      {
        name: "description",
        content:
          "Doztra Forms : créez, publiez et analysez vos formulaires en quelques minutes. Éditeur visuel, partage par lien et QR code, réponses en temps réel.",
      },
      { property: "og:title", content: "Doztra Forms — Créez des formulaires modernes" },
      {
        property: "og:description",
        content: "Créez, publiez et analysez vos formulaires en ligne avec Doztra Forms.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://forms.doztra.cloud/" },
    ],
    links: [
      { rel: "canonical", href: "https://forms.doztra.cloud/" },
      { rel: "preload", as: "image", href: doztraLogo, fetchpriority: "high" },
    ],
  }),
  component: LandingPage,
});

type Billing = "monthly" | "yearly";

function LandingPage() {
  const [billing, setBilling] = useState<Billing>("monthly");
  const navigate = useNavigate();
  const { data: isAuthed } = useIsAuthenticated();

  useEffect(() => {
    if (isAuthed) {
      navigate({ to: "/dashboard", replace: true }).catch(() => {});
    }
  }, [isAuthed, navigate]);

  return (
    <main className="min-h-screen bg-surface text-foreground">
      {/* NAV */}
      <header className="container mx-auto flex items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="bg-white p-1.5 shadow-sm" style={{ borderRadius: 10 }}>
            <DoztraLogo className="size-8" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">Doztra Forms</span>
        </Link>
        <nav className="hidden items-center gap-8 md:flex">
          <a
            href="#features"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Fonctionnalités
          </a>
          <a
            href="#pricing"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Tarifs
          </a>
          <Link
            to="/trust"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Confiance
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          {isAuthed ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center rounded-full border border-foreground/15 bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
            >
              Tableau de bord
            </Link>
          ) : (
            <>
              <Link
                to="/auth"
                className="hidden text-sm text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
              >
                Se connecter
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center justify-center rounded-full border border-foreground/15 bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:border-foreground/30"
              >
                Commencer
              </Link>
            </>
          )}
        </div>
      </header>

      {/* HERO */}
      <section className="relative mx-4 mt-2 overflow-hidden rounded-3xl border border-border bg-background bg-dot-pattern sm:mx-6">
        <div className="relative px-6 pb-24 pt-20 sm:pt-28 lg:pt-32">
          {/* Floating decorative cards */}
          <FloatingCards />

          {/* Hero content */}
          <div className="relative z-10 mx-auto max-w-3xl text-center">
            <div className="mx-auto mb-8 inline-flex animate-fade-up rounded-2xl bg-white p-3 shadow-[0_8px_24px_-12px_rgba(11,30,64,0.25)]">
              <DoztraLogo className="size-10" />
            </div>
            <h1
              className="animate-fade-up font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl"
              style={{ animationDelay: "60ms" }}
            >
              Créez, partagez et analysez
              <br />
              <span className="text-muted-foreground">tous vos formulaires</span>
            </h1>
            <p
              className="mx-auto mt-6 max-w-xl animate-fade-up text-base text-muted-foreground sm:text-lg"
              style={{ animationDelay: "140ms" }}
            >
              La plateforme moderne pour bâtir des formulaires interactifs, les diffuser par lien ou
              QR code et suivre les réponses en temps réel.
            </p>
            <div
              className="mt-10 flex animate-fade-up flex-wrap justify-center gap-3"
              style={{ animationDelay: "220ms" }}
            >
              <CreateFormCTA />
              <ViewExampleCTA />
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="container mx-auto px-6 py-24">
        <div className="mx-auto max-w-2xl text-center">
          <span className="label-eyebrow text-muted-foreground">Fonctionnalités</span>
          <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Tout pour créer des formulaires qui convertissent
          </h2>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          <FeatureCard
            icon={<Sparkles className="size-5" />}
            title="Éditeur visuel"
            desc="Glissez-déposez vos champs, personnalisez le branding et publiez en quelques clics."
          />
          <FeatureCard
            icon={<QrCode className="size-5" />}
            title="Partage par QR code"
            desc="Chaque formulaire dispose d'un QR code prêt à imprimer ou scanner depuis un mobile."
          />
          <FeatureCard
            icon={<BarChart3 className="size-5" />}
            title="Analyse en temps réel"
            desc="Visualisez les réponses dès leur arrivée et exportez vos données quand vous voulez."
          />
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="container mx-auto px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            Tarifs
          </span>
          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight sm:text-5xl">
            Des offres simples
          </h2>
          <div className="mt-8 flex justify-center">
            <div
              role="tablist"
              aria-label="Période de facturation"
              className="inline-flex items-center gap-1 rounded-full border border-border bg-background p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={billing === "monthly"}
                onClick={() => setBilling("monthly")}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  billing === "monthly"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Mensuel
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={billing === "yearly"}
                onClick={() => setBilling("yearly")}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${
                  billing === "yearly"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Annuel
                <span
                  className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest ${
                    billing === "yearly"
                      ? "bg-accent text-accent-foreground"
                      : "bg-accent/10 text-accent"
                  }`}
                >
                  −2 mois
                </span>
              </button>
            </div>
          </div>
        </div>
        <div className="mx-auto mt-14 grid max-w-5xl gap-6 md:grid-cols-3 md:items-start">
          <PricingCard
            billing={billing}
            name="Découverte"
            tagline="Parfait pour démarrer."
            price="0"
            features={[
              "Jusqu'à 3 formulaires",
              "Réponses illimitées",
              "QR code & lien public",
              "Export CSV",
            ]}
          />
          <PricingCard
            billing={billing}
            highlighted
            name="Pro"
            tagline="Pour les créateurs réguliers."
            price="9"
            badge="Meilleur choix"
            features={[
              "Formulaires illimités",
              "Branding personnalisé",
              "Logique conditionnelle",
              "Notifications e-mail",
              "Support prioritaire",
            ]}
          />
          <PricingCard
            billing={billing}
            name="Équipe"
            tagline="Pour les organisations."
            price="19"
            features={[
              "Tout Pro inclus",
              "Espaces collaboratifs",
              "Rôles & permissions",
              "Audit & journalisation",
            ]}
          />
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mx-4 mb-6 mt-16 overflow-hidden rounded-3xl border border-border bg-background bg-dot-pattern px-8 py-14 sm:mx-6 sm:px-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Link to="/" className="flex items-center gap-2.5">
              <div className="bg-white p-1.5 shadow-sm" style={{ borderRadius: 10 }}>
                <DoztraLogo className="size-7" />
              </div>
              <span className="font-display text-base font-semibold">Doztra Forms</span>
            </Link>
            <p className="mt-5 max-w-sm font-display text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
              Restez organisé et boostez vos collectes.
            </p>
          </div>

          <FooterCol
            title="Produit"
            links={[
              { label: "Fonctionnalités", href: "#features" },
              { label: "Exemples", to: "/examples" },
              { label: "Tarifs", href: "#pricing" },
              { label: "Sécurité", to: "/trust" },
            ]}
          />
          <FooterCol
            title="Compte"
            links={
              isAuthed
                ? [{ label: "Tableau de bord", to: "/dashboard" }]
                : [
                    { label: "Se connecter", to: "/auth" },
                    { label: "Créer un compte", to: "/auth" },
                  ]
            }
          />
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs font-mono text-muted-foreground sm:flex-row sm:items-center">
          <span>© {new Date().getFullYear()} Doztra · Tous droits réservés</span>
          <span>Conçu avec soin pour les créateurs de formulaires.</span>
        </div>
      </footer>
    </main>
  );
}

/* ------------------------- Floating decorative cards ------------------------ */

function FloatingCards() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* Top-left sticky note */}
      <div
        className="absolute left-4 top-6 hidden w-56 -rotate-3 animate-float md:block lg:left-12"
        style={{ animationDelay: "0s" }}
      >
        <div
          className="rounded-md p-4 shadow-[0_10px_30px_-10px_rgba(11,30,64,0.25)]"
          style={{ background: "#FDF6B2" }}
        >
          <p className="font-display text-sm leading-snug text-[#0B1E40]">
            Lancez votre prochain formulaire en moins de 2 minutes.
          </p>
        </div>
        <div className="ml-6 mt-2 inline-flex size-10 items-center justify-center rounded-xl bg-accent text-accent-foreground shadow-md">
          <Check className="size-5" />
        </div>
      </div>

      {/* Top-right reminder card */}
      <div
        className="absolute right-4 top-8 hidden w-60 rotate-2 animate-float md:block lg:right-12"
        style={{ animationDelay: "1.2s" }}
      >
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_12px_32px_-12px_rgba(11,30,64,0.18)]">
          <div className="flex items-center justify-between">
            <span className="font-display text-sm font-semibold">Réponses</span>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Live
            </span>
          </div>
          <div className="mt-3 flex items-end gap-1.5">
            {[40, 65, 30, 80, 55, 90, 70].map((h, i) => (
              <div
                key={i}
                className="w-3 rounded-sm bg-accent/80"
                style={{ height: `${h * 0.5}px` }}
              />
            ))}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">+24 réponses aujourd'hui</p>
        </div>
      </div>

      {/* Bottom-left form preview */}
      <div
        className="absolute bottom-4 left-4 hidden w-64 -rotate-2 animate-float md:block lg:left-12"
        style={{ animationDelay: "0.6s" }}
      >
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_12px_32px_-12px_rgba(11,30,64,0.18)]">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center rounded-md bg-accent/10 text-accent">
              <ClipboardList className="size-4" />
            </div>
            <span className="font-display text-sm font-semibold">Sondage clients</span>
          </div>
          <div className="mt-3 space-y-2">
            <div className="rounded-md border border-border px-3 py-2 text-xs text-muted-foreground">
              Quelle fonctionnalité préférez-vous ?
            </div>
            <div className="flex items-center gap-2 rounded-md bg-accent/10 px-3 py-2 text-xs text-accent">
              <span className="size-3 rounded-full border-2 border-accent bg-accent" />
              Éditeur visuel
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-right QR / logic card */}
      <div
        className="absolute bottom-6 right-4 hidden w-56 rotate-3 animate-float md:block lg:right-12"
        style={{ animationDelay: "1.8s" }}
      >
        <div className="rounded-2xl border border-border bg-card p-4 shadow-[0_12px_32px_-12px_rgba(11,30,64,0.18)]">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center rounded-md bg-foreground/5 text-foreground">
              <GitBranch className="size-4" />
            </div>
            <span className="font-display text-sm font-semibold">Logique conditionnelle</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Affichez les champs selon les réponses précédentes.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <div className="grid size-9 place-items-center rounded-md bg-foreground text-background">
              <QrCode className="size-4" />
            </div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              QR prêt
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------- CTAs ---------------------------------- */

function useIsAuthenticated() {
  return useQuery({
    queryKey: ["landing", "auth-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return !!data.user;
    },
    staleTime: 60_000,
  });
}

function CreateFormCTA() {
  const navigate = useNavigate();
  const { data: isAuthed } = useIsAuthenticated();
  const createFn = useServerFn(createForm);
  const [navigating, setNavigating] = useState(false);
  const mutation = useMutation({
    mutationFn: () => createFn(),
    onSuccess: ({ id }) => {
      setNavigating(true);
      navigate({ to: "/forms/$id/edit", params: { id } }).catch(() => setNavigating(false));
    },
    onError: (e: Error) => {
      setNavigating(false);
      toast.error(e.message ?? "Impossible de créer le formulaire");
    },
  });

  function handleClick() {
    if (!isAuthed) {
      setNavigating(true);
      navigate({ to: "/auth" }).catch(() => setNavigating(false));
      return;
    }
    mutation.mutate();
  }

  const loading = mutation.isPending || navigating;
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-7 py-3.5 text-sm font-semibold text-accent-foreground shadow-[0_10px_24px_-10px_color-mix(in_oklab,var(--accent)_70%,transparent)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0"
    >
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin" />
          Création…
        </>
      ) : (
        <>
          Créer un formulaire
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
        </>
      )}
    </button>
  );
}

function ViewExampleCTA() {
  return (
    <Link
      to="/examples"
      className="inline-flex items-center justify-center gap-2 rounded-full border border-foreground/15 bg-background px-7 py-3.5 text-sm font-semibold text-foreground transition-colors hover:border-foreground/30 hover:bg-muted"
    >
      <Eye className="size-4" />
      Voir un exemple
    </Link>
  );
}

/* --------------------------------- Helpers --------------------------------- */

function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="group rounded-2xl border border-border bg-card p-6 transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_28px_-16px_rgba(11,30,64,0.25)]">
      <div className="grid size-10 place-items-center rounded-xl bg-accent/10 text-accent">
        {icon}
      </div>
      <h3 className="mt-5 font-display text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

function PricingCard({
  name,
  tagline,
  price,
  features,
  highlighted,
  badge,
  billing,
}: {
  name: string;
  tagline: string;
  price: string;
  features: string[];
  highlighted?: boolean;
  badge?: string;
  billing: Billing;
}) {
  const { data: isAuthed } = useIsAuthenticated();
  const ctaTo = isAuthed ? "/dashboard" : "/auth";
  const ctaLabel = isAuthed ? "Tableau de bord" : "Commencer";

  const monthly = Number(price);
  const isFree = monthly === 0;
  const isYearly = billing === "yearly";
  const yearlyTotal = monthly * 10;
  const savings = monthly * 2;
  const effectiveMonthly = isYearly ? yearlyTotal / 12 : monthly;
  const displayPrice = isYearly ? yearlyTotal : monthly;
  const suffix = isFree ? "" : isYearly ? "/an" : "/mois";

  const formatMoney = (n: number) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);

  if (highlighted) {
    return (
      <div className="relative rounded-2xl bg-accent p-6 text-accent-foreground shadow-[0_20px_50px_-20px_color-mix(in_oklab,var(--accent)_70%,transparent)] md:-mt-4">
        {badge && (
          <span className="absolute -top-3 right-5 inline-flex items-center gap-1 rounded-full bg-foreground px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-background shadow">
            <Zap className="size-3" /> {badge}
          </span>
        )}
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold">{name}</h3>
        </div>
        <p className="mt-1 text-sm text-accent-foreground/85">{tagline}</p>
        <div className="mt-6 flex items-end gap-1">
          <span className="font-display text-5xl font-bold leading-none">
            {formatMoney(displayPrice)}
          </span>
          {suffix && <span className="pb-1 text-sm text-accent-foreground/85">{suffix}</span>}
        </div>
        {!isFree && isYearly && (
          <p className="mt-2 text-xs text-accent-foreground/85">
            Soit {formatMoney(effectiveMonthly)}/mois · Économisez {formatMoney(savings)}/an
          </p>
        )}
        <Link
          to={ctaTo}
          className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-background px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-background/90"
        >
          {ctaLabel}
        </Link>

        <ul className="mt-6 space-y-2.5 text-sm">
          {features.map((f) => (
            <li key={f} className="flex items-center gap-2">
              <Check className="size-4 shrink-0" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-card p-6">
      <h3 className="font-display text-lg font-semibold">{name}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{tagline}</p>
      <div className="mt-6 flex items-end gap-1">
        <span className="font-display text-5xl font-bold leading-none">
          {formatMoney(displayPrice)}
        </span>
        {suffix && <span className="pb-1 text-sm text-muted-foreground">{suffix}</span>}
      </div>
      {!isFree && isYearly && (
        <p className="mt-2 text-xs text-muted-foreground">
          Soit {formatMoney(effectiveMonthly)}/mois · Économisez {formatMoney(savings)}/an
        </p>
      )}
      <Link
        to={ctaTo}
        className="mt-6 inline-flex w-full items-center justify-center rounded-full bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:bg-accent/90"
      >
        {ctaLabel}
      </Link>

      <ul className="mt-6 space-y-2.5 text-sm text-muted-foreground">
        {features.map((f) => (
          <li key={f} className="flex items-center gap-2">
            <Check className="size-4 shrink-0 text-accent" />
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FooterCol({
  title,
  links,
}: {
  title: string;
  links: { label: string; href?: string; to?: string }[];
}) {
  return (
    <div>
      <h4 className="font-display text-sm font-semibold">{title}</h4>
      <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
        {links.map((l) =>
          l.to ? (
            <li key={l.label}>
              <Link to={l.to} className="transition-colors hover:text-foreground">
                {l.label}
              </Link>
            </li>
          ) : (
            <li key={l.label}>
              <a href={l.href} className="transition-colors hover:text-foreground">
                {l.label}
              </a>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
