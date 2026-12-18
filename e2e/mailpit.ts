import type { APIRequestContext } from "@playwright/test";

// Lecture des emails envoyés par l'API pendant les tests (Mailpit, faux serveur SMTP).
// CI : service Mailpit du job e2e. Local : `MAILPIT_URL` si Mailpit n'est pas sur 8025.
const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://127.0.0.1:8025";

type SearchResult = { messages: Array<{ ID: string }> };
type Message = { Text: string };

/**
 * Attend l'email de confirmation envoyé à `email` et renvoie le chemin du lien
 * (`/auth/verify?token=…`). L'API envoie en file : l'email arrive peu après la réponse.
 */
export async function waitForVerificationPath(
  request: APIRequestContext,
  email: string,
): Promise<string> {
  for (let attempt = 0; attempt < 40; attempt++) {
    const search = await request.get(`${MAILPIT_URL}/api/v1/search`, {
      params: { query: `to:${email}` },
    });
    if (search.ok()) {
      const { messages } = (await search.json()) as SearchResult;
      if (messages.length > 0) {
        const res = await request.get(`${MAILPIT_URL}/api/v1/message/${messages[0].ID}`);
        const { Text } = (await res.json()) as Message;
        const match = Text.match(/https?:\/\/[^\s]+?(\/auth\/verify\?token=[A-Za-z0-9_-]{43})/);
        if (match) return match[1];
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Aucun email de confirmation reçu pour ${email}`);
}
