import { createIsomorphicFn } from "@tanstack/react-start";

/**
 * En-têtes à joindre à un appel d'API fait **au rendu serveur** pour le compte d'un visiteur.
 *
 * L'API compte ses limites de débit par adresse IP et ne croit `X-Forwarded-For` que s'il vient
 * de loopback (le serveur du site). On reprend donc l'en-tête posé par le serveur web frontal et
 * on y ajoute l'adresse du pair, comme le relais `/api`. Sans cela, tous les visiteurs
 * partageraient le quota de l'adresse du serveur du site.
 *
 * Dans le navigateur, rien à ajouter : l'appel passe par le relais `/api`.
 */
export const visitorForwardingHeaders = createIsomorphicFn()
  .server(async (): Promise<Record<string, string>> => {
    const { getRequestHeader, getRequestIP } = await import("@tanstack/react-start/server");
    const received = getRequestHeader("x-forwarded-for")?.trim();
    const peer = getRequestIP();
    const chain = [received, peer].filter(Boolean).join(", ");
    return chain ? { "x-forwarded-for": chain } : {};
  })
  .client(async (): Promise<Record<string, string>> => ({}));
