import type { APIRoute } from 'astro';
import { servePrototypeBlob } from '../../lib/serve-prototype-blob';
import { isAuthed } from '../../lib/sumble-auth';

export const prerender = false;

// The Sumble demo's scripts, drawer/popover partials and assets, from the private Blob
// store (scripts/upload-sumble-demo.mjs), behind the /sumble password
export const GET: APIRoute = (context) =>
  servePrototypeBlob('sumble', context, { isAuthed, loginPath: '/sumble' });
