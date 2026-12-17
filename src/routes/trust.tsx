import { createFileRoute, Link } from "@tanstack/react-router";
import { DoztraLogo } from "@/components/layout/DoztraLogo";
import doztraLogo from "@/assets/doztra-logo.png";

export const Route = createFileRoute("/trust")({
  head: () => ({
    meta: [
      { title: "Confiance & sécurité — Doztra Forms" },
      {
        name: "description",
        content:
          "Comment Doztra Forms protège vos formulaires et les données de vos répondants : authentification, chiffrement, hébergement et confidentialité.",
      },
      { property: "og:title", content: "Confiance & sécurité — Doztra Forms" },
      {
        property: "og:description",
        content:
          "Pratiques de sécurité, confidentialité et conservation des données chez Doztra Forms.",
      },
      { property: "og:type", content: "article" },
      { property: "og:url", content: "https://forms.doztra.cloud/trust" },
    ],
    links: [
      { rel: "canonical", href: "https://forms.doztra.cloud/trust" },
      { rel: "preload", as: "image", href: doztraLogo, fetchpriority: "high" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: "Comment nous protégeons vos formulaires",
          description:
            "Pratiques de sécurité, confidentialité et conservation des données chez Doztra Forms.",
          author: { "@type": "Organization", name: "Doztra" },
          publisher: { "@type": "Organization", name: "Doztra" },
        }),
      },
    ],
  }),
  component: TrustPage,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-6 shadow-sm">
      <h2 className="font-display text-lg font-semibold tracking-tight text-foreground">{title}</h2>
      <div className="mt-3 space-y-2 text-sm leading-relaxed text-foreground/70">{children}</div>
    </section>
  );
}

function TrustPage() {
  return (
    <div className="min-h-screen bg-surface font-sans text-foreground">
      <header className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2">
            <DoztraLogo className="size-9" />
            <span className="font-display text-sm font-semibold tracking-tight">Doztra Forms</span>
          </Link>
          <Link to="/auth" className="text-sm font-medium text-foreground/70 hover:text-foreground">
            Se connecter
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12">
        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wider text-accent">
            Confiance & sécurité
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Comment nous protégeons vos formulaires
          </h1>
          <p className="mt-3 text-sm text-foreground/60">
            Cette page est maintenue par l'équipe Doztra Forms pour répondre aux questions courantes
            de sécurité et de confidentialité. Il s'agit de contenu éditorial, non d'une
            certification indépendante.
          </p>
        </div>

        <div className="grid gap-4">
          <Section title="Authentification & accès">
            <p>
              L'accès aux comptes utilisateurs s'appuie sur une authentification email / mot de
              passe et la connexion via Google. Les sessions sont gérées par notre fournisseur
              d'authentification managé et chaque utilisateur ne peut accéder qu'à ses propres
              formulaires et réponses.
            </p>
            <p>
              Les permissions sont appliquées côté serveur à l'aide de règles de sécurité au niveau
              des lignes (RLS) afin qu'aucun utilisateur ne puisse consulter ou modifier les données
              d'un autre compte.
            </p>
          </Section>

          <Section title="Données collectées">
            <p>
              Nous traitons deux types de données : les informations de compte (email, nom)
              nécessaires à votre connexion, et les contenus que vous créez (formulaires, réponses,
              fichiers de marque comme votre logo).
            </p>
            <p>
              Les répondants à un formulaire publié soumettent uniquement les informations que vous
              leur demandez. Nous n'ajoutons pas de pixels de suivi ni de profilage publicitaire sur
              les pages publiques de formulaires.
            </p>
          </Section>

          <Section title="Hébergement & chiffrement en transit">
            <p>
              L'application est hébergée sur une infrastructure cloud managée. Tout le trafic entre
              votre navigateur et nos serveurs est chiffré via HTTPS (TLS). Les données stockées le
              sont sur des bases gérées par notre fournisseur, avec chiffrement au repos appliqué
              par celui-ci.
            </p>
          </Section>

          <Section title="Visibilité des formulaires publics">
            <p>
              Lorsqu'un formulaire est publié, son titre, sa description et ses champs deviennent
              accessibles à toute personne disposant du lien. Les réponses soumises restent privées
              et ne sont visibles que par le propriétaire du formulaire connecté à son compte.
            </p>
            <p>
              Les identifiants internes des comptes propriétaires ne sont pas exposés aux visiteurs
              publics.
            </p>
          </Section>

          <Section title="Conservation & suppression">
            <p>
              Vous pouvez à tout moment dépublier ou supprimer un formulaire depuis votre espace. La
              suppression d'un formulaire entraîne la suppression des réponses associées.
            </p>
            <p>
              Pour toute demande relative à vos données personnelles (accès, rectification,
              suppression de compte), contactez-nous via l'adresse ci-dessous.
            </p>
          </Section>

          <Section title="Signalement d'un problème de sécurité">
            <p>
              Si vous pensez avoir identifié une vulnérabilité, merci de nous écrire à l'adresse de
              contact de votre administrateur Doztra Forms. Nous étudions chaque signalement et
              répondons dans les meilleurs délais.
            </p>
          </Section>

          <Section title="Limites de cette page">
            <p>
              Ce document décrit les contrôles activés au moment de sa rédaction. Il ne constitue
              pas un engagement contractuel ni une certification de conformité (RGPD, ISO, SOC 2,
              etc.). Pour toute exigence spécifique, contactez-nous avant de publier des formulaires
              contenant des données sensibles.
            </p>
          </Section>
        </div>

        <div className="mt-10 text-center">
          <Link to="/" className="text-sm font-medium text-accent hover:underline">
            ← Retour à l'accueil
          </Link>
        </div>
      </main>
    </div>
  );
}
