import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Loader2, MailWarning } from "lucide-react";
import { toast } from "sonner";
import { DoztraLogo } from "@/components/layout/DoztraLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api/client";
import { resendVerification, verifyEmail } from "@/lib/api/auth";

const GENERIC_MESSAGE = "Une erreur est survenue. Veuillez réessayer.";

function errorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 429) {
      return "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
    }
    // 422 : jeton mal formé ; même message que pour un lien invalide ou expiré.
    if (error.status === 422) {
      return "Ce lien de confirmation est invalide ou a expiré. Demandez-en un nouveau.";
    }
    return error.message || GENERIC_MESSAGE;
  }
  return GENERIC_MESSAGE;
}

// /auth/verify, paramètre token : lien de l'email de confirmation, à usage unique (jeton de
// confirmation, pas de session). Route non imbriquée sous /auth.
export const Route = createFileRoute("/auth_/verify")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>) => ({
    token: typeof search.token === "string" ? search.token : "",
  }),
  head: () => ({
    meta: [
      { title: "Confirmation de l'adresse email — Doztra Forms" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { token } = Route.useSearch();

  // Le lien ne sert qu'une fois : une seule requête par jeton (pas de nouvel essai, pas de
  // second appel au remontage du composant).
  const verification = useQuery({
    queryKey: ["auth", "verify-email", token],
    queryFn: async () => {
      await verifyEmail(token);
      return true;
    },
    enabled: token.length > 0,
    retry: false,
    staleTime: Infinity,
    gcTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });

  const failed = token.length === 0 || verification.isError;

  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4 font-sans">
      <div className="w-full max-w-md rounded-xl border border-border bg-white p-8 text-center shadow-md">
        <Link to="/" aria-label="Accueil Doztra Forms" className="inline-flex">
          <DoztraLogo className="size-10" />
        </Link>

        {!failed && verification.isPending && (
          <div className="mt-6" role="status">
            <Loader2 className="mx-auto size-8 animate-spin text-foreground/50" />
            <p className="mt-4 text-sm text-muted-foreground">Confirmation de votre adresse…</p>
          </div>
        )}

        {verification.isSuccess && (
          <div className="mt-6">
            <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
            <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-foreground">
              Adresse email confirmée
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Vous pouvez maintenant vous connecter.
            </p>
            <Button asChild className="mt-6 bg-accent text-accent-foreground hover:bg-accent/90">
              <Link to="/auth">Se connecter</Link>
            </Button>
          </div>
        )}

        {failed && (
          <div className="mt-6">
            <MailWarning className="mx-auto size-10 text-amber-500" />
            <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-foreground">
              Lien invalide ou expiré
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {token.length === 0
                ? "Ce lien de confirmation est invalide ou a expiré. Demandez-en un nouveau."
                : errorMessage(verification.error)}
            </p>
            <ResendForm />
          </div>
        )}
      </div>
    </main>
  );
}

function ResendForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await resendVerification(email);
      setSent(true);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <p className="mt-6 text-sm text-foreground" role="status">
        Si un compte non confirmé existe pour cette adresse, un nouveau lien vient d'être envoyé.
        Consultez votre boîte mail.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-3 text-left">
      <div className="space-y-1.5">
        <Label htmlFor="email-resend">Email</Label>
        <Input
          id="email-resend"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <Button
        type="submit"
        disabled={loading}
        className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
      >
        {loading ? "Envoi…" : "Renvoyer le lien"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        <Link to="/auth" className="underline underline-offset-2 hover:text-foreground">
          Retour à la connexion
        </Link>
      </p>
    </form>
  );
}
