import { type ReactNode, useEffect, useState } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import {
  LayoutGrid,
  FileText,
  LogOut,
  Plus,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  X,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { DoztraLogo } from "./DoztraLogo";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { createForm } from "@/lib/forms.functions";
import { getBackofficeContext } from "@/lib/backoffice.functions";
import { toast } from "sonner";

const COLLAPSE_KEY = "doztra:sidebar:collapsed";

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const createFn = useServerFn(createForm);

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    try {
      const v = localStorage.getItem(COLLAPSE_KEY);
      if (v === "1") setCollapsed(true);
    } catch {
      /* noop */
    }
  }, []);

  function toggleCollapsed() {
    setCollapsed((c) => {
      const next = !c;
      try {
        localStorage.setItem(COLLAPSE_KEY, next ? "1" : "0");
      } catch {
        /* noop */
      }
      return next;
    });
  }

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  const createMutation = useMutation({
    mutationFn: () => createFn(),
    onSuccess: ({ id }) => {
      toast.success("Formulaire créé");
      queryClient.invalidateQueries({ queryKey: ["forms"] });
      navigate({ to: "/forms/$id/edit", params: { id } });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    try {
      await supabase.auth.signOut({ scope: "global" });
    } catch {
      /* noop */
    }
    try {
      // Purge any residual Supabase tokens from storage
      for (const storage of [window.localStorage, window.sessionStorage]) {
        const keys: string[] = [];
        for (let i = 0; i < storage.length; i++) {
          const k = storage.key(i);
          if (k && (k.startsWith("sb-") || k.includes("supabase"))) keys.push(k);
        }
        keys.forEach((k) => storage.removeItem(k));
      }
      // Expire any sb-* cookies on current host
      document.cookie.split(";").forEach((c) => {
        const name = c.split("=")[0]?.trim();
        if (!name) return;
        if (name.startsWith("sb-") || name.includes("supabase")) {
          document.cookie = `${name}=; Max-Age=0; path=/`;
          document.cookie = `${name}=; Max-Age=0; path=/; domain=${window.location.hostname}`;
        }
      });
    } catch {
      /* noop */
    }
    setHasSession(false);
    navigate({ to: "/", replace: true });
  }

  const navItems = [
    { to: "/dashboard", label: "Tableau de bord", icon: LayoutGrid },
    { to: "/forms", label: "Formulaires", icon: FileText },
  ] as const;

  const ctxFn = useServerFn(getBackofficeContext);
  const [hasSession, setHasSession] = useState(false);
  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) setHasSession(!!data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setHasSession(!!session);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);
  const { data: backofficeCtx } = useQuery({
    queryKey: ["backoffice-context"],
    queryFn: () => ctxFn({}),
    retry: false,
    staleTime: 5 * 60 * 1000,
    enabled: hasSession,
  });
  const hasBackoffice = !!backofficeCtx;

  const headerTitle = (() => {
    if (pathname.startsWith("/dashboard")) return "Tableau de bord";
    if (pathname.includes("/edit")) return "Éditeur de formulaire";
    if (pathname.includes("/responses")) return "Réponses";
    if (pathname.startsWith("/forms")) return "Mes formulaires";
    return "Doztra Forms";
  })();

  const sidebarWidth = collapsed ? "md:w-20" : "md:w-60";
  const mainMargin = collapsed ? "md:ml-20" : "md:ml-60";

  return (
    <div className="flex min-h-screen bg-surface font-sans text-foreground">
      {/* Mobile backdrop */}
      {mobileOpen && (
        <button
          aria-label="Fermer la navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-foreground/30 backdrop-blur-sm md:hidden"
        />
      )}

      {/* Sidebar */}
      <nav
        aria-label="Navigation principale"
        className={`fixed left-0 top-0 z-50 flex h-full w-60 flex-col border-r border-border bg-white py-6 transition-[width,transform] duration-200 ease-out ${sidebarWidth} ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } md:translate-x-0`}
      >
        {/* Header logo + close (mobile) */}
        <div
          className={`flex items-center px-4 ${collapsed ? "md:justify-center md:px-0" : "justify-between"}`}
        >
          <Link
            to="/dashboard"
            aria-label="Doztra Forms accueil"
            className="flex items-center gap-2"
          >
            <DoztraLogo className="size-10 shrink-0" />
            {!collapsed && (
              <span className="font-display text-sm font-semibold tracking-tight md:inline">
                Doztra
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Fermer"
            className="md:hidden flex size-8 items-center justify-center rounded-md text-foreground/60 hover:bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Nav items */}
        <div className={`mt-8 flex flex-col gap-1 ${collapsed ? "md:px-2" : "px-3"} px-3`}>
          {navItems.map((item) => {
            const active =
              pathname === item.to ||
              (item.to === "/forms" && pathname.startsWith("/forms")) ||
              (item.to === "/dashboard" && pathname === "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  collapsed ? "md:justify-center md:px-0" : ""
                } ${
                  active
                    ? "bg-accent/10 text-accent"
                    : "text-foreground/60 hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="size-4 shrink-0" />
                <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
              </Link>
            );
          })}
        </div>

        {/* Bottom group: backoffice + sign out, separated */}
        <div className="mt-auto flex flex-col gap-1 pt-2">
          <div className={`border-t border-border ${collapsed ? "md:mx-2" : "mx-3"}`} />
          {hasBackoffice && (
            <Link
              to="/backoffice"
              title={collapsed ? "Backoffice" : undefined}
              aria-label="Backoffice"
              className={`mx-3 mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-amber-700 transition-colors hover:bg-amber-50 ${
                collapsed ? "md:justify-center md:px-0 md:mx-2" : ""
              }`}
            >
              <ShieldCheck className="size-4 shrink-0" />
              <span className={collapsed ? "md:hidden" : ""}>Backoffice</span>
            </Link>
          )}

          {/* Sign out */}
          <button
            onClick={handleSignOut}
            aria-label="Se déconnecter"
            title={collapsed ? "Se déconnecter" : undefined}
            className={`mx-3 mb-1 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground/60 transition-colors hover:bg-muted hover:text-foreground ${
              collapsed ? "md:justify-center md:px-0 md:mx-2" : ""
            }`}
          >
            <LogOut className="size-4 shrink-0" />
            <span className={collapsed ? "md:hidden" : ""}>Se déconnecter</span>
          </button>
        </div>

        {/* Desktop collapse toggle */}
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Élargir la barre latérale" : "Réduire la barre latérale"}
          aria-expanded={!collapsed}
          className="hidden md:flex absolute -right-3 top-20 size-6 items-center justify-center rounded-full border border-border bg-white text-foreground/60 shadow-md hover:text-foreground hover:bg-muted"
        >
          {collapsed ? (
            <PanelLeftOpen className="size-3.5" />
          ) : (
            <PanelLeftClose className="size-3.5" />
          )}
        </button>
      </nav>

      {/* Main */}
      <main className={`flex-1 min-w-0 transition-[margin] duration-200 ease-out ${mainMargin}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border bg-white/90 backdrop-blur px-4 sm:px-6 md:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Ouvrir la navigation"
              className="md:hidden flex size-9 items-center justify-center rounded-md text-foreground/60 hover:bg-muted"
            >
              <Menu className="size-5" />
            </button>
            <h1 className="font-display text-sm font-semibold tracking-tight truncate">
              {headerTitle}
            </h1>
            {import.meta.env.DEV && (
              <span
                title="Environnement de développement — données isolées de la production"
                className="hidden sm:inline-flex items-center rounded-md border border-amber-400/40 bg-amber-50 px-2 py-0.5 text-[10px] font-mono font-semibold uppercase tracking-widest text-amber-700"
              >
                DEV
              </span>
            )}
          </div>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={createMutation.isPending}
            className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-lg shadow-md font-semibold text-xs shrink-0"
            size="sm"
          >
            <Plus className="size-4" />
            <span className="hidden sm:inline">Créer un formulaire</span>
            <span className="sm:hidden">Créer</span>
          </Button>
        </header>
        <div className="mx-auto max-w-7xl p-4 sm:p-6 md:p-8">{children}</div>
      </main>
    </div>
  );
}
