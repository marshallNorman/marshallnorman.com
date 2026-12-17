import type { APIContext, AstroCookies } from 'astro';
import { get } from '@vercel/blob';
import { serverEnv } from './password-gate';
import { isAuthed as showcaseAuthed } from './showcase-auth';

type Gate = { isAuthed: (cookies: AstroCookies) => boolean; loginPath: string };
const SHOWCASE: Gate = { isAuthed: showcaseAuthed, loginPath: '/showcase' };

// Serves a prototype from the private Blob store, behind a password gate
// (the showcase password unless another `gate` is passed). `prefix` is the blob
// folder it was uploaded to, e.g. "prototypes" by
// scripts/upload-showcase-prototypes.mjs or "sumble" by scripts/upload-sumble-demo.mjs.
export async function servePrototypeBlob(
  prefix: string,
  { params, cookies, redirect }: Pick<APIContext, 'params' | 'cookies' | 'redirect'>,
  gate: Gate = SHOWCASE,
) {
  if (!gate.isAuthed(cookies)) return redirect(gate.loginPath, 302);

  const path = params.path || 'index.html';
  if (path.includes('..') || path.startsWith('/')) {
    return new Response('Not found', { status: 404 });
  }

  // On Vercel the SDK authenticates with the function's OIDC token; locally
  // these come from .env.local (`vercel env pull`).
  const result = await get(`${prefix}/${path}`, {
    access: 'private',
    storeId: serverEnv('BLOB_STORE_ID'),
    oidcToken: process.env.VERCEL_OIDC_TOKEN ? undefined : serverEnv('VERCEL_OIDC_TOKEN'),
    // index.html and showcase overrides are small and change on re-upload;
    // skip Blob's CDN cache so updates show up immediately
    useCache: path.startsWith('assets/'),
  }).catch(() => null);

  if (!result || result.statusCode !== 200) {
    return new Response('Not found', { status: 404 });
  }

  return new Response(result.stream, {
    headers: {
      'Content-Type': result.blob.contentType,
      // Asset filenames are hashed, but the upload script patches some of
      // them in place, so cache for a day rather than forever
      'Cache-Control': path.startsWith('assets/') ? 'private, max-age=86400' : 'private, no-cache',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
