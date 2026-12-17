import { call, client } from "./client";

/** Utilisateur connecté, tel que renvoyé par l'API (UserTransformer). */
export type AuthUser = Awaited<ReturnType<typeof getProfile>>;

/** Profil de l'utilisateur connecté ; rejette une ApiError 401 sans session. */
export async function getProfile() {
  const { data } = await call(client.api.account.profile({}));
  return data;
}

export async function login(input: { email: string; password: string }) {
  const { data } = await call(client.api.auth.login({ body: input }));
  return data;
}

export async function signup(input: {
  fullName: string | null;
  email: string;
  password: string;
  passwordConfirmation: string;
}) {
  const { data } = await call(client.api.auth.signup({ body: input }));
  return data;
}

export async function logout() {
  await call(client.api.account.logout({}));
}

/** Connexion Google : l'API redirige vers Google, puis revient sur /dashboard. */
export const GOOGLE_REDIRECT_PATH = "/api/v1/auth/google/redirect";

/** Confirme l'adresse email (lien reçu par email). N'ouvre pas de session. */
export async function verifyEmail(token: string) {
  await call(client.api.auth.verifyEmail({ body: { token } }));
}

/** Renvoie le lien de confirmation (réponse identique que le compte existe ou non). */
export async function resendVerification(email: string) {
  await call(client.api.auth.resendVerification({ body: { email } }));
}
