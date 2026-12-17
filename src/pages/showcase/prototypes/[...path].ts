import type { APIRoute } from 'astro';
import { servePrototypeBlob } from '../../../lib/serve-prototype-blob';

export const prerender = false;

// The Design Studio mirror (Agentic Studio, Playbook, DPM Notifications, ...)
export const GET: APIRoute = (context) => servePrototypeBlob('prototypes', context);
