import { type ReactNode } from "react";

export const boPrimaryBtn = "bg-amber-500 text-slate-950 hover:bg-amber-400 disabled:opacity-60";
export const boOutlineBtn =
  "border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700 hover:text-white";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Users,
  FileText,
  Inbox,
  ScrollText,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

type NavItem = { to: string; label: string; icon: typeof Users };

const NAV: NavItem[] = [
  { to: "/backoffice", label: "Vue d'ensemble", icon: LayoutDashboard },
  { to: "/backoffice/users", label: "Utilisateurs", icon: Users },
  { to: "/backoffice/forms", label: "Formulaires", icon: FileText },
  { to: "/backoffice/responses", label: "Réponses", icon: Inbox },
  { to: "/backoffice/audit", label: "Audit", icon: ScrollText },
];

export function BackofficeShell({
  children,
  env,
  isSuperadmin,
  email,
}: {
  children: ReactNode;
  env: string;
  isSuperadmin: boolean;
  email: string | null;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      <aside className="hidden w-64 shrink-0 border-r border-slate-800 bg-slate-900/60 md:flex md:flex-col">
        <div className="flex items-center gap-2 px-4 py-5 border-b border-slate-800">
          <ShieldCheck className="h-5 w-5 text-amber-400" />
          <div>
            <div className="text-sm font-semibold">Backoffice</div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              {isSuperadmin ? "Superadmin" : "Admin"} · {env}
            </div>
          </div>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-1">
          {NAV.map((item) => {
            const active =
              item.to === "/backoffice" ? pathname === "/backoffice" : pathname.startsWith(item.to);
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-amber-500/10 text-amber-300"
                    : "text-slate-300 hover:bg-slate-800/60 hover:text-white",
                )}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-800 p-3 text-xs text-slate-400">
          <div className="truncate">{email}</div>
          <Link
            to="/dashboard"
            className="mt-2 inline-flex items-center gap-1 text-slate-300 hover:text-white"
          >
            <ArrowLeft className="h-3 w-3" /> Retour au dashboard
          </Link>
        </div>
      </aside>
      <main className="flex-1 min-w-0">
        <header className="flex items-center justify-between border-b border-slate-800 bg-slate-900/40 px-4 py-3 md:px-8">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-400 md:hidden" />
            <h1 className="text-sm font-semibold">Console superadmin</h1>
            <Badge variant="outline" className="border-amber-500/40 text-amber-300">
              {env}
            </Badge>
          </div>
          <Link to="/dashboard" className="text-xs text-slate-300 hover:text-white md:hidden">
            ← Dashboard
          </Link>
        </header>
        <div className="px-4 py-6 md:px-8 md:py-8">{children}</div>
      </main>
    </div>
  );
}
