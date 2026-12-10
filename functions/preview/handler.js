// "Get a Preview" form handler: POST /api/preview (and GET /api/preview/config).
//
// Cloudflare secrets (Workers > blueseatstudios > Settings > Variables and Secrets):
//   TURNSTILE_SITE_KEY    Turnstile widget site key (served to the page by /api/preview/config)
//   TURNSTILE_SECRET_KEY  Turnstile secret, used to verify the token server-side
//   RESEND_API_KEY        Resend API key (shared with the TA demo alerts)
//   NOTIFY_FROM           optional sender, e.g. "Blue Seat Studios <alerts@blueseatstudios.com>"
// Local preview: put Turnstile's test keys in .dev.vars (git-ignored) plus EMAIL_DRY_RUN=1.

// ── Lead scoring (BUILD_SPEC.md). Change the numbers here and nowhere else. ──
export const SCORING = {
  tiers: { hot: 5, warm: 2 },                 // Hot: score ≥ 5 · Warm: 2–4 · Cold: below 2
  decision: { 'I make the decision': 3, 'I recommend': 1 },
  timeline: { 'This term': 2, 'Next term': 2, 'Within a year': 1 },
  learners500Plus: ['500–2,000', '2,000–10,000', '10,000+'],
  learnersPoints: 1,
  personalDomains: ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com', 'aol.com'],
  personalPenalty: -2,
};

const NOTIFY_TO = 'licensing@blueseatstudios.com';
const CALENDLY = 'https://calendly.com/rachelbrian';

// Allowed dropdown answers (anything else is stored as blank).
const CHOICES = {
  interest: ['Threat Assessment', 'Alcohol Awareness', 'Sexual Harassment Prevention', 'Bystander Intervention', 'Consent (K–12)', 'Cybersecurity', 'Culture Builder Series', 'Several or a bundle'],
  decision: ['I make the decision', 'I recommend', 'I’m researching'],
  timeline: ['This term', 'Next term', 'Within a year', 'Just exploring'],
  learners: ['Under 500', '500–2,000', '2,000–10,000', '10,000+'],
};

export function scoreLead(lead) {
  const domain = String(lead.email || '').split('@').pop().toLowerCase().trim();
  const personal = SCORING.personalDomains.includes(domain);
  let score = 0;
  score += SCORING.decision[lead.decision] || 0;
  score += SCORING.timeline[lead.timeline] || 0;
  if (SCORING.learners500Plus.includes(lead.learners)) score += SCORING.learnersPoints;
  if (personal) score += SCORING.personalPenalty;
  const tier = score >= SCORING.tiers.hot ? 'Hot' : score >= SCORING.tiers.warm ? 'Warm' : 'Cold';
  return { score, tier, personal };
}

const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
});

async function verifyTurnstile(env, token, ip) {
  if (!env.TURNSTILE_SECRET_KEY || !token) return false;
  const body = new FormData();
  body.append('secret', env.TURNSTILE_SECRET_KEY);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    const out = await r.json();
    return out.success === true;
  } catch {
    return false;
  }
}

function emailText(lead, s, meta) {
  const rows = [
    ['Name', lead.name], ['Work email', lead.email], ['Organization', lead.org], ['Role', lead.role],
    ['Course interest', lead.interest], ['Decision role', lead.decision], ['Timeline', lead.timeline],
    ['Learners', lead.learners], ['Score', String(s.score)], ['Tier', s.tier],
    ['Personal email', s.personal ? 'Yes' : 'No'], ['Submitted', meta.time], ['Country', meta.country],
  ];
  return rows.map(([k, v]) => `${k}: ${v || '—'}`).join('\n')
    + (s.tier === 'Hot' ? `\n\nThis lead was shown the "Book a call" button (${CALENDLY}).` : '');
}

async function sendEmail(env, subject, text, replyTo) {
  if (env.EMAIL_DRY_RUN === '1') {
    console.log(`[preview] EMAIL_DRY_RUN — would send to ${NOTIFY_TO}\nSubject: ${subject}\n${text}`);
    return true;
  }
  if (!env.RESEND_API_KEY) { console.error('[preview] RESEND_API_KEY is not set'); return false; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.NOTIFY_FROM || 'Blue Seat Studios <alerts@blueseatstudios.com>',
        to: [NOTIFY_TO],
        reply_to: replyTo || undefined,
        subject, text,
      }),
    });
    if (!r.ok) console.error('[preview] Resend error', r.status, await r.text());
    return r.ok;
  } catch (e) {
    console.error('[preview] Resend request failed', e);
    return false;
  }
}

export async function handlePreview(request, env) {
  const url = new URL(request.url);

  if (url.pathname === '/api/preview/config' && request.method === 'GET') {
    return json({ siteKey: env.TURNSTILE_SITE_KEY || '' });
  }
  if (url.pathname !== '/api/preview') return json({ ok: false, error: 'Not found' }, 404);
  if (request.method !== 'POST') return json({ ok: false, error: 'Method not allowed' }, 405);

  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: 'Bad request' }, 400); }
  const clip = (k, n) => String(form.get(k) || '').trim().replace(/\s+/g, ' ').slice(0, n);
  const pick = (k) => { const v = clip(k, 80); return CHOICES[k].includes(v) ? v : ''; };

  if (clip('website', 200)) return json({ ok: true, tier: 'Cold' }); // honeypot: bots fill hidden fields

  const lead = {
    name: clip('name', 120), email: clip('email', 200), org: clip('org', 160), role: clip('role', 160),
    interest: pick('interest'), decision: pick('decision'), timeline: pick('timeline'), learners: pick('learners'),
  };
  if (!lead.name || !lead.org || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(lead.email)) {
    return json({ ok: false, error: 'Please fill in your name, work email and organization.' }, 400);
  }

  const ip = request.headers.get('CF-Connecting-IP') || '';
  if (!(await verifyTurnstile(env, String(form.get('cf-turnstile-response') || ''), ip))) {
    return json({ ok: false, error: 'We couldn’t confirm you’re not a bot. Please try the check again.' }, 403);
  }

  const s = scoreLead(lead);
  const meta = { time: new Date().toISOString(), country: request.headers.get('CF-IPCountry') || '' };
  const subject = `[${s.tier.toUpperCase()}] Preview request – ${lead.org}`;
  const sent = await sendEmail(env, subject, emailText(lead, s, meta), lead.email);
  if (!sent) {
    return json({ ok: false, error: 'Something went wrong sending your request. Please email licensing@blueseatstudios.com and we’ll get right back to you.' }, 502);
  }

  const out = { ok: true, tier: s.tier };
  if (s.tier === 'Hot') {
    const q = new URLSearchParams({ name: lead.name, email: lead.email });
    out.calendly = `${CALENDLY}?${q}`;
  }
  return json(out);
}
