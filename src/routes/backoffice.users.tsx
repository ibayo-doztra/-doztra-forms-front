import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  listAllUsers,
  setUserRole,
  setBackofficePermissions,
  deleteUser,
  getBackofficeContext,
} from "@/lib/backoffice.functions";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { boPrimaryBtn, boOutlineBtn } from "@/components/backoffice/BackofficeShell";

export const Route = createFileRoute("/backoffice/users")({
  component: UsersPage,
});

const SECTIONS = ["users", "forms", "responses", "audit", "stats"] as const;
const LEVELS = ["read", "write", "delete"] as const;

type UserRow = {
  id: string;
  email: string | null;
  roles: string[];
  last_sign_in_at: string | null;
  permissions: Record<string, boolean | string | null> | null;
};

function UsersPage() {
  const qc = useQueryClient();
  const listFn = useServerFn(listAllUsers);
  const ctxFn = useServerFn(getBackofficeContext);
  const setRoleFn = useServerFn(setUserRole);
  const setPermsFn = useServerFn(setBackofficePermissions);
  const delFn = useServerFn(deleteUser);

  const { data: ctx } = useQuery({ queryKey: ["backoffice-context"], queryFn: () => ctxFn({}) });
  const { data: users, isLoading } = useQuery({
    queryKey: ["bo-users"],
    queryFn: () => listFn({}),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["bo-users"] });

  const roleMut = useMutation({
    mutationFn: (vars: { userId: string; role: "superadmin" | "backoffice"; grant: boolean }) =>
      setRoleFn({ data: vars }),
    onSuccess: () => {
      toast.success("Rôle mis à jour");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const permsMut = useMutation({
    mutationFn: (vars: { userId: string; permissions: Record<string, boolean> }) =>
      setPermsFn({ data: vars }),
    onSuccess: () => {
      toast.success("Permissions mises à jour");
      refresh();
      setPermsUser(null);
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const delMut = useMutation({
    mutationFn: (userId: string) => delFn({ data: { userId } }),
    onSuccess: () => {
      toast.success("Utilisateur supprimé");
      refresh();
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const [permsUser, setPermsUser] = useState<UserRow | null>(null);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Utilisateurs</h2>
        <p className="text-sm text-slate-400">Gérez les rôles et la matrice de permissions.</p>
      </div>

      {isLoading || !users ? (
        <div className="text-sm text-slate-400">Chargement…</div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-slate-800">
          <table className="min-w-full divide-y divide-slate-800 text-sm">
            <thead className="bg-slate-900/60 text-xs uppercase tracking-wide text-slate-400">
              <tr>
                <th className="px-3 py-2 text-left">Email</th>
                <th className="px-3 py-2 text-left">Rôles</th>
                <th className="px-3 py-2 text-left">Dernière connexion</th>
                <th className="px-3 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {users.map((u) => {
                const isSuper = u.roles.includes("superadmin");
                const isBack = u.roles.includes("backoffice") || isSuper;
                return (
                  <tr key={u.id} className="hover:bg-slate-900/40">
                    <td className="px-3 py-2 font-medium text-white">{u.email ?? "—"}</td>
                    <td className="px-3 py-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {ctx?.isSuperadmin && (
                          <label className="inline-flex items-center gap-1 text-xs">
                            <Checkbox
                              checked={isSuper}
                              onCheckedChange={(v) =>
                                roleMut.mutate({ userId: u.id, role: "superadmin", grant: !!v })
                              }
                            />
                            Superadmin
                          </label>
                        )}
                        <label className="inline-flex items-center gap-1 text-xs">
                          <Checkbox
                            checked={isBack}
                            disabled={isSuper}
                            onCheckedChange={(v) =>
                              roleMut.mutate({ userId: u.id, role: "backoffice", grant: !!v })
                            }
                          />
                          Backoffice
                        </label>
                      </div>
                    </td>
                    <td className="px-3 py-2 text-slate-400">
                      {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString() : "—"}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className={`mr-2 ${boOutlineBtn}`}
                        onClick={() => setPermsUser(u as UserRow)}
                      >
                        Permissions
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="destructive">
                            Supprimer
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Supprimer cet utilisateur ?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Cette action est irréversible. {u.email}
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Annuler</AlertDialogCancel>
                            <AlertDialogAction onClick={() => delMut.mutate(u.id)}>
                              Supprimer
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!permsUser} onOpenChange={(o) => !o && setPermsUser(null)}>
        <DialogContent className="border-slate-800 bg-slate-950 text-slate-100 sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Permissions — {permsUser?.email ?? "—"}</DialogTitle>
            <DialogDescription className="text-slate-400">
              Cochez les accès accordés pour chaque section du backoffice.
            </DialogDescription>
          </DialogHeader>
          {permsUser && (
            <PermissionsMatrix
              key={permsUser.id}
              userId={permsUser.id}
              initial={(permsUser.permissions ?? {}) as Record<string, boolean>}
              disabled={permsUser.roles.includes("superadmin")}
              onCancel={() => setPermsUser(null)}
              onSave={(perms) => permsMut.mutate({ userId: permsUser.id, permissions: perms })}
              saving={permsMut.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PermissionsMatrix({
  userId,
  initial,
  disabled,
  onSave,
  onCancel,
  saving,
}: {
  userId: string;
  initial: Record<string, boolean>;
  disabled: boolean;
  onSave: (perms: Record<string, boolean>) => void;
  onCancel: () => void;
  saving?: boolean;
}) {
  const [state, setState] = useState<Record<string, boolean>>(() => {
    const base: Record<string, boolean> = {};
    for (const s of SECTIONS) for (const l of LEVELS) base[`${s}_${l}`] = !!initial[`${s}_${l}`];
    return base;
  });
  return (
    <div className="text-left" key={userId}>
      {disabled && (
        <p className="mb-2 text-xs text-amber-400">
          Superadmin : toutes les permissions sont implicites.
        </p>
      )}
      <table className="w-full text-xs">
        <thead>
          <tr className="text-slate-400">
            <th className="px-2 py-1 text-left">Section</th>
            {LEVELS.map((l) => (
              <th key={l} className="px-2 py-1">
                {l}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SECTIONS.map((s) => (
            <tr key={s}>
              <td className="px-2 py-1 capitalize text-slate-200">{s}</td>
              {LEVELS.map((l) => {
                const k = `${s}_${l}`;
                return (
                  <td key={l} className="px-2 py-1 text-center">
                    <Checkbox
                      checked={!!state[k]}
                      disabled={disabled}
                      onCheckedChange={(v) => setState((p) => ({ ...p, [k]: !!v }))}
                    />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <DialogFooter className="mt-4">
        <Button size="sm" variant="outline" className={boOutlineBtn} onClick={onCancel}>
          Annuler
        </Button>
        <Button
          size="sm"
          className={boPrimaryBtn}
          disabled={disabled || saving}
          onClick={() => onSave(state)}
        >
          Enregistrer
        </Button>
      </DialogFooter>
    </div>
  );
}
