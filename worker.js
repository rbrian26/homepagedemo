// Runs only for /ta-demo/* and /api/* (see run_worker_first in wrangler.jsonc);
// everything else is served straight from dist/.
import { onRequest } from './functions/ta-demo/_middleware.js';
import { handlePreview } from './functions/preview/handler.js';
import { atapDigest } from './functions/ta-demo/_digest.js';

export default {
  // Daily ATAP digest email (crons in wrangler.jsonc). DIGEST_SAMPLE is only set when sending a test by hand.
  scheduled(event, env, ctx) {
    const sample = !!env.DIGEST_SAMPLE;
    ctx.waitUntil(atapDigest(env, { sample, force: sample }).then((s) => console.log('atap digest:', s)));
  },
  fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/ta-demo' || pathname.startsWith('/ta-demo/')) {
      return onRequest({ request, env, waitUntil: (p) => ctx.waitUntil(p), next: () => env.ASSETS.fetch(request) });
    }
    if (pathname === '/api/preview' || pathname.startsWith('/api/preview/')) {
      return handlePreview(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
