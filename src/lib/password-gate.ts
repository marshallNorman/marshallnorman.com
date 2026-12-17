import { createHmac, timingSafeEqual } from 'node:crypto';
import type { AstroCookies } from 'astro';

// Password gates for private sections (/showcase, /sumble). Each password lives
// in a Vercel env var (the repo is public).

// Dynamic key so Vite doesn't inline secrets into the bundle; the
// import.meta.env fallback covers `astro dev` reading .env/.env.local.
// Runtime `process.env` first, like src/pages/api/now-playing.json.ts.
export function serverEnv(key: string): string | undefined {
  return process.env[key] ?? (import.meta.env as Record<string, string | undefined>)[key];
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

const MAX_AGE = 60 * 60 * 24 * 30;

// `envKey` holds the password, `cookie` the signed-in token, scoped to `path`
export function createPasswordGate({ envKey, cookie, path }: { envKey: string; cookie: string; path: string }) {
  const getPassword = () => serverEnv(envKey);

  // Keyed with the password, so the cookie can't be forged and rotating
  // the password signs everyone out.
  const authToken = (password: string) => createHmac('sha256', password).update(`marshallnorman.com${path}`).digest('hex');

  return {
    isConfigured(): boolean {
      return !!getPassword();
    },

    checkPassword(input: string): boolean {
      const password = getPassword();
      return !!password && safeEqual(input, password);
    },

    isAuthed(cookies: AstroCookies): boolean {
      const password = getPassword();
      const value = cookies.get(cookie)?.value;
      return !!password && !!value && safeEqual(value, authToken(password));
    },

    setAuthCookie(cookies: AstroCookies): void {
      cookies.set(cookie, authToken(getPassword()!), {
        httpOnly: true,
        sameSite: 'lax',
        secure: import.meta.env.PROD,
        path,
        maxAge: MAX_AGE,
      });
    },
  };
}
