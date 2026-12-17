#!/usr/bin/env node
// Uploads the Sumble demo (built in ~/sumble-flat) to the private Blob store that
// backs /sumble (src/pages/sumble/index.astro and [...path].ts, behind SUMBLE_PASSWORD).
// Its files hold mock account data (people, teams), so they live in Blob, not this
// public repo. Safe to re-run after changing the demo.
//
// Usage (credentials from `vercel env pull .env.local`):
//   bun --env-file=.env.local scripts/upload-sumble-demo.mjs [~/sumble-flat]
//
// Uploads only the demo itself: index.html, app.js, brief.js, partials/, assets/.
// Never capture/ (raw page captures), tools/ or node_modules/.

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, extname } from 'node:path';
import { homedir } from 'node:os';
import { put } from '@vercel/blob';

const root = process.argv[2] ?? join(homedir(), 'sumble-flat');
const PREFIX = 'sumble';
const INCLUDE = ['index.html', 'app.js', 'brief.js', 'partials', 'assets'];

// The SDK reads BLOB_READ_WRITE_TOKEN, or VERCEL_OIDC_TOKEN + BLOB_STORE_ID, from the env
const hasCreds = process.env.BLOB_READ_WRITE_TOKEN || (process.env.VERCEL_OIDC_TOKEN && process.env.BLOB_STORE_ID);
if (!hasCreds) {
  console.error('Usage: bun --env-file=.env.local scripts/upload-sumble-demo.mjs [demo dir]');
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

async function walk(path) {
  if (!(await stat(path)).isDirectory()) return [path];
  const entries = await readdir(path, { withFileTypes: true });
  return (await Promise.all(entries.map((e) => walk(join(path, e.name))))).flat();
}

const files = (await Promise.all(INCLUDE.map((p) => walk(join(root, p)))))
  .flat()
  .filter((f) => !f.endsWith('.DS_Store'))
  .map((f) => [f, relative(root, f)]);

let done = 0;
async function upload([file, path]) {
  const ext = extname(file).toLowerCase();
  if (!TYPES[ext]) throw new Error(`Unexpected file type: ${path}`);
  await put(`${PREFIX}/${path}`, await readFile(file), {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: TYPES[ext],
  });
  done++;
  if (done % 10 === 0 || done === files.length) console.log(`${done}/${files.length}`);
}

// Small worker pool
const queue = [...files];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    while (queue.length) await upload(queue.shift());
  }),
);
console.log(`Done: ${files.length} files to ${PREFIX}/`);
