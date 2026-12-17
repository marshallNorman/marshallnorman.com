import type { APIRoute } from 'astro';
import { servePrototypeBlob } from '../../../lib/serve-prototype-blob';

export const prerender = false;

// A newer Design Studio snapshot, kept separate so the main mirror doesn't
// change; showcase-chrome.js keeps it on #/AgenticAnalytics
export const GET: APIRoute = (context) => servePrototypeBlob('agentic-analytics', context);
