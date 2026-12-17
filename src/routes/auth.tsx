import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "sonner";
import { DoztraLogo } from "@/components/layout/DoztraLogo";
import doztraLogo from "@/assets/doztra-logo.png";

function PasswordInput({
  id,
  value,
  onChange,
  required,
  minLength,
  autoComplete,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  minLength?: number;
  autoComplete?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input
        id={id}
        type={show ? "text" : "password"}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pr-10"
      />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        aria-label={show ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={show}
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-muted-foreground hover:text-foreground"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </div>
  );
}

type PwdRule = { label: string; test: (v: string) => boolean };
const PWD_RULES: PwdRule[] = [
  { label: "Au moins 8 caractères", test: (v) => v.length >= 8 },
  { label: "Une lettre majuscule", test: (v) => /[A-Z]/.test(v) },
  { label: "Une lettre minuscule", test: (v) => /[a-z]/.test(v) },
  { label: "Un chiffre", test: (v) => /\d/.test(v) },
  { label: "Un caractère spécial", test: (v) => /[^A-Za-z0-9]/.test(v) },
];

function getPwdScore(v: string) {
  return PWD_RULES.reduce((s, r) => s + (r.test(v) ? 1 : 0), 0);
}

function PasswordStrength({ value }: { value: string }) {
  const score = getPwdScore(value);
  const levels = [
    { label: "Très faible", color: "bg-destructive" },
    { label: "Faible", color: "bg-destructive" },
    { label: "Moyen", color: "bg-amber-500" },
    { label: "Bon", color: "bg-amber-400" },
    { label: "Fort", color: "bg-emerald-500" },
    { label: "Excellent", color: "bg-emerald-600" },
  ];
  const current = levels[score];
  return (
    <div className="mt-2 space-y-2" aria-live="polite">
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors ${
              i < score ? current.color : "bg-muted"
            }`}
          />
        ))}
      </div>
      {value.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Robustesse : <span className="font-medium text-foreground">{current.label}</span>
        </p>
      )}
      <ul className="space-y-1">
        {PWD_RULES.map((r) => {
          const ok = r.test(value);
          return (
            <li
              key={r.label}
              className={`text-xs flex items-center gap-1.5 ${
                ok ? "text-emerald-600" : "text-muted-foreground"
              }`}
            >
              <span aria-hidden="true">{ok ? "✓" : "○"}</span>
              {r.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.44.34-2.11V7.05H2.18A11 11 0 0 0 1 12c0 1.77.42 3.44 1.18 4.95l3.66-2.84Z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38Z"
      />
    </svg>
  );
}

/** A thrown fetch failure (offline, blocked request) never has a readable message. */
function networkErrorMessage(err: unknown) {
  const raw = err instanceof Error ? err.message : String(err ?? "");
  if (/failed to fetch|networkerror|load failed|fetch/i.test(raw)) {
    return "Connexion au serveur impossible. Vérifiez votre connexion internet et réessayez.";
  }
  return "Une erreur est survenue. Veuillez réessayer.";
}

/** Map Supabase auth errors to clear French messages. */
function authErrorMessage(error: { message?: string; code?: string; status?: number }) {
  const code = error.code ?? "";
  const msg = error.message ?? "";
  if (code === "weak_password" || /weak|pwned/i.test(msg)) {
    return "Ce mot de passe est trop courant ou trop faible. Choisissez-en un autre.";
  }
  if (code === "user_already_exists" || /already registered|already exists/i.test(msg)) {
    return "Un compte existe déjà avec cet email. Connectez-vous.";
  }
  if (code === "invalid_credentials" || /invalid login credentials/i.test(msg)) {
    return "Email ou mot de passe incorrect.";
  }
  if (code === "email_not_confirmed" || /email not confirmed/i.test(msg)) {
    return "Votre adresse email n'est pas encore confirmée. Consultez votre boîte mail.";
  }
  if (code === "validation_failed" || /invalid.*email/i.test(msg)) {
    return "Adresse email invalide.";
  }
  if (code === "over_email_send_rate_limit" || /rate limit|too many/i.test(msg)) {
    return "Trop de tentatives. Patientez quelques minutes avant de réessayer.";
  }
  if (code === "signup_disabled") {
    return "Les inscriptions sont temporairement désactivées.";
  }
  if (/failed to fetch|network/i.test(msg)) return networkErrorMessage(msg);
  return msg || "Une erreur est survenue. Veuillez réessayer.";
}

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Connexion — Doztra Forms" },
      {
        name: "description",
        content:
          "Connectez-vous ou créez un compte Doztra Forms pour créer, publier et analyser vos formulaires en ligne.",
      },
      { property: "og:title", content: "Accédez à votre espace — Doztra Forms" },
      {
        property: "og:description",
        content:
          "Connexion à Doztra Forms : gérez vos formulaires, partagez vos liens et suivez vos réponses.",
      },
      { property: "og:url", content: "https://forms.doztra.cloud/auth" },
    ],
    links: [
      { rel: "canonical", href: "https://forms.doztra.cloud/auth" },
      { rel: "preload", as: "image", href: doztraLogo, fetchpriority: "high" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) return toast.error(authErrorMessage(error));
      toast.success("Bienvenue !");
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(networkErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setLoading(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        setLoading(false);
        return toast.error(result.error.message ?? "Échec de la connexion Google");
      }
      if (result.redirected) return;
      toast.success("Bienvenue !");
      navigate({ to: "/dashboard" });
    } catch (err) {
      setLoading(false);
      toast.error(networkErrorMessage(err));
    }
  }

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    if (getPwdScore(password) < 4) {
      return toast.error("Mot de passe trop faible : respectez au moins 4 règles.");
    }
    if (password !== confirmPassword) {
      return toast.error("Les mots de passe ne correspondent pas");
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: { full_name: fullName },
        },
      });
      if (error) return toast.error(authErrorMessage(error));

      // An existing (already registered) email comes back with an empty identities array.
      if (data.user && (data.user.identities?.length ?? 0) === 0) {
        return toast.error("Un compte existe déjà avec cet email. Connectez-vous.");
      }

      setPassword("");
      setConfirmPassword("");

      if (!data.session) {
        // Email confirmation is required: no session yet, stay on this page.
        toast.success(
          "Compte créé. Vérifiez votre boîte mail pour confirmer votre adresse, puis connectez-vous.",
        );
        return;
      }

      toast.success("Compte créé. Vous êtes connecté.");
      navigate({ to: "/dashboard" });
    } catch (err) {
      toast.error(networkErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  const reduce = useReducedMotion();
  const EASE_OUT = [0.22, 1, 0.36, 1] as const;
  const EASE_SNAP = [0.32, 0.72, 0, 1] as const;
  const t = (delay = 0, duration = 0.7, ease: readonly number[] = EASE_OUT): Transition =>
    reduce ? { duration: 0 } : { duration, delay, ease: ease as unknown as Transition["ease"] };

  return (
    <main className="min-h-screen grid lg:grid-cols-2 bg-surface">
      {/* Left: navy hero */}
      <div className="hidden lg:flex flex-col justify-between bg-navy text-white p-12 relative overflow-hidden">
        <motion.div
          initial={{ opacity: 0, y: -12, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={t(0.1, 0.6, EASE_SNAP)}
        >
          <Link
            to="/"
            aria-label="Accueil Doztra Forms"
            className="inline-flex items-center gap-3 rounded-md transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
          >
            <motion.div
              initial={{ scale: 0.85 }}
              animate={{ scale: 1 }}
              transition={t(0.15, 0.55, EASE_SNAP)}
              className="bg-white p-1.5 shadow-sm"
              style={{ borderRadius: "10px" }}
            >
              <DoztraLogo className="size-10" />
            </motion.div>
            <span className="font-display text-xl font-semibold tracking-tight">Doztra Forms</span>
          </Link>
        </motion.div>

        <div className="space-y-6 max-w-md relative z-10">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.5 }}
            transition={t(0.3, 0.6)}
            className="text-[10px] uppercase tracking-widest font-mono"
          >
            Plateforme de formulaires
          </motion.p>
          <h1 className="font-display text-4xl xl:text-5xl font-bold tracking-tight leading-[1.05]">
            <span className="inline-block">Créez, publiez, analysez. </span>
            <span className="inline-block text-accent">En quelques minutes.</span>
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={t(0.7, 0.7)}
            className="text-white/60 text-base leading-relaxed"
          >
            Construisez des formulaires soignés avec un éditeur visuel, partagez-les en un lien et
            visualisez les réponses en temps réel.
          </motion.p>
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.4 }}
          transition={t(0.95, 0.6)}
          className="text-xs font-mono"
        >
          © Doztra · Tous droits réservés
        </motion.p>

        {/* deco halo */}
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={t(0, 1.4)}
          className="absolute -right-32 -bottom-32 size-96 rounded-full bg-accent/10 blur-3xl"
        />
      </div>

      {/* Right: form */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={t(0.2, 0.7)}
          className="w-full max-w-md space-y-8"
        >
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={t(0.3, 0.55)}
            className="lg:hidden"
          >
            <Link
              to="/"
              aria-label="Accueil Doztra Forms"
              className="inline-flex items-center gap-3"
            >
              <DoztraLogo className="size-10" />
              <span className="font-display text-xl font-semibold">Doztra Forms</span>
            </Link>
          </motion.div>

          <div>
            <motion.h2
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={t(0.35, 0.6)}
              className="font-display text-2xl font-bold tracking-tight"
            >
              Accédez à votre espace
            </motion.h2>
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={t(0.43, 0.6)}
              className="text-sm text-muted-foreground mt-1"
            >
              Connectez-vous ou créez votre compte pour gérer vos formulaires.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={t(0.5, 0.6)}
            className="space-y-3"
          >
            <Button
              type="button"
              variant="outline"
              onClick={handleGoogle}
              disabled={loading}
              className="w-full gap-2"
            >
              <GoogleIcon />
              Continuer avec Google
            </Button>
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
              </div>
              <div className="relative flex justify-center text-[10px] uppercase tracking-widest font-mono">
                <span className="bg-surface px-2 text-muted-foreground">ou</span>
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={t(0.65, 0.55, EASE_SNAP)}
          >
            <Tabs defaultValue="login" className="w-full">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login">Connexion</TabsTrigger>
                <TabsTrigger value="signup">Inscription</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4 mt-6">
                  {[
                    <div key="email" className="space-y-2">
                      <Label htmlFor="email-login">Email</Label>
                      <Input
                        id="email-login"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="vous@exemple.com"
                      />
                    </div>,
                    <div key="pwd" className="space-y-2">
                      <Label htmlFor="pwd-login">Mot de passe</Label>
                      <PasswordInput
                        id="pwd-login"
                        required
                        minLength={6}
                        autoComplete="current-password"
                        value={password}
                        onChange={setPassword}
                      />
                    </div>,
                    <Button
                      key="submit"
                      type="submit"
                      disabled={loading}
                      className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                    >
                      {loading ? "Connexion…" : "Se connecter"}
                    </Button>,
                  ].map((node, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={t(0.75 + i * 0.06, 0.5)}
                    >
                      {node}
                    </motion.div>
                  ))}
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4 mt-6">
                  {[
                    <div key="name" className="space-y-2">
                      <Label htmlFor="name-signup">Nom complet</Label>
                      <Input
                        id="name-signup"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Marie Dupont"
                      />
                    </div>,
                    <div key="email" className="space-y-2">
                      <Label htmlFor="email-signup">Email</Label>
                      <Input
                        id="email-signup"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>,
                    <div key="pwd" className="space-y-2">
                      <Label htmlFor="pwd-signup">Mot de passe</Label>
                      <PasswordInput
                        id="pwd-signup"
                        required
                        minLength={8}
                        autoComplete="new-password"
                        value={password}
                        onChange={setPassword}
                      />
                      <PasswordStrength value={password} />
                    </div>,
                    <div key="pwd-confirm" className="space-y-2">
                      <Label htmlFor="pwd-signup-confirm">Confirmer le mot de passe</Label>
                      <PasswordInput
                        id="pwd-signup-confirm"
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={setConfirmPassword}
                      />
                      {confirmPassword.length > 0 && confirmPassword !== password && (
                        <p className="text-xs text-destructive">
                          Les mots de passe ne correspondent pas.
                        </p>
                      )}
                    </div>,
                    <Button
                      key="submit"
                      type="submit"
                      disabled={loading}
                      className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                    >
                      {loading ? "Création…" : "Créer mon compte"}
                    </Button>,
                  ].map((node, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={t(0.75 + i * 0.06, 0.5)}
                    >
                      {node}
                    </motion.div>
                  ))}
                </form>
              </TabsContent>
            </Tabs>
          </motion.div>
        </motion.div>
      </div>
    </main>
  );
}
