// Daily ATAP digest, run by the cron in wrangler.jsonc (see scheduled() in worker.js).
// Emails at 7 AM US Eastern, only when the last 24 hours had ATAP activity, through the April 1, 2027
// email (which covers March 31, the last day of ATAP access). Needs RESEND_API_KEY; NOTIFY_FROM optional.
const DIGEST_TO = ['rachel@blueseatstudios.com', 'sydney@blueseatstudios.com'];
const LAST_SEND = '2027-04-01'; // US Eastern date of the final digest
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nyDate = (d) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(d); // YYYY-MM-DD
const nyHour = (d) => Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', hourCycle: 'h23' }).format(d));

const SAMPLE = (now) => {
  const ago = (h) => new Date(now - h * 3600e3).toISOString();
  return [
    { name: 'Jordan Ellis', org: 'Northfield University', email: 'jordan.ellis@example.edu', first: ago(20), last: ago(20), visits: 1, videos: { 'Series: Intro to Safety Culture': { pct: 100, t: ago(19) }, 'Series: The Pathway to Violence': { pct: 50, t: ago(19) } } },
    { name: 'Priya Shah', org: 'Lakeside County Schools', email: 'pshah@example.org', first: ago(6), last: ago(6), visits: 1, videos: {} },
    { name: 'Marcus Lee', org: 'Riverbend College', email: 'mlee@example.edu', first: ago(60), last: ago(3), visits: 3, videos: { 'Series: When to Share a Concern': { pct: 75, t: ago(3) }, 'Series: Intro to Safety Culture': { pct: 100, t: ago(50) } } },
  ];
};

// Splits records into new sign-ups and returning visitors for the 24 hours before `now`.
export function digestRows(records, now) {
  const since = new Date(now - 864e5).toISOString();
  const recent = (r) => Object.entries(r.videos || {}).filter(([, v]) => v.t >= since).sort((a, b) => (a[1].t < b[1].t ? -1 : 1));
  const fresh = records.filter((r) => r.first >= since);
  const back = records.filter((r) => r.first < since && (r.last >= since || recent(r).length));
  return { fresh: fresh.map((r) => ({ ...r, recent: recent(r) })), back: back.map((r) => ({ ...r, recent: recent(r) })) };
}

export function digestEmail({ fresh, back }, now, { sample = false, adminUrl }) {
  const day = new Date(now - 864e5).toLocaleDateString('en-US', { timeZone: 'America/New_York', weekday: 'long', month: 'long', day: 'numeric' });
  const subject = `${sample ? '[Sample] ' : ''}ATAP demo: ${fresh.length} new, ${back.length} returning`;
  const vids = (r) => (r.recent.length ? r.recent.map(([v, s]) => `${v} (${s.pct}%)`) : ['No videos yet']);
  const textPerson = (r, extra = '') => `- ${r.name}, ${r.org}, ${r.email}${extra}\n${vids(r).map((v) => `    ${v}`).join('\n')}`;
  const text = [
    sample ? 'SAMPLE: made-up visitors, to show the format.\n' : '',
    `ATAP demo activity since ${day}, 7 AM Eastern`,
    fresh.length ? `\nNEW SIGN-UPS (${fresh.length})\n${fresh.map((r) => textPerson(r)).join('\n')}` : '',
    back.length ? `\nRETURNING (${back.length})\n${back.map((r) => textPerson(r, `, visit ${r.visits}`)).join('\n')}` : '',
    `\nFull list: ${adminUrl}`,
  ].filter(Boolean).join('\n');
  const htmlPerson = (r, extra = '') => `<tr><td style="padding:10px 0;border-bottom:1px solid #e6eff4"><b>${esc(r.name)}</b>, ${esc(r.org)}${extra}<br><span style="color:#5a7685">${esc(r.email)}</span><br><span style="font-size:13px">${vids(r).map(esc).join('<br>')}</span></td></tr>`;
  const section = (title, rows) => (rows ? `<h3 style="margin:22px 0 4px;color:#096f9c;font-size:15px;text-transform:uppercase;letter-spacing:.06em">${title}</h3><table style="width:100%;border-collapse:collapse">${rows}</table>` : '');
  const html = `<div style="font-family:Helvetica,Arial,sans-serif;color:#12303d;max-width:560px;line-height:1.45">
${sample ? '<p style="background:#fff0ea;padding:8px 12px;border-radius:8px"><b>Sample:</b> made-up visitors, to show the format.</p>' : ''}
<p style="margin:0">ATAP demo activity since ${esc(day)}, 7 AM Eastern</p>
${section(`New sign-ups (${fresh.length})`, fresh.map((r) => htmlPerson(r)).join(''))}
${section(`Returning (${back.length})`, back.map((r) => htmlPerson(r, ` &middot; visit ${r.visits}`)).join(''))}
<p style="margin-top:22px"><a href="${esc(adminUrl)}" style="color:#096f9c;font-weight:bold">Open the full list</a></p></div>`;
  return { subject, text, html };
}

// Returns a short status string (useful in logs): sent, quiet, ended, not-7am, no-key, or send-failed:<status>.
export async function atapDigest(env, { now = new Date(), sample = false, force = false } = {}) {
  if (!force && nyDate(now) > LAST_SEND) return 'ended';
  if (!force && nyHour(now) !== 7) return 'not-7am'; // two crons cover 7 AM in both EST and EDT; only one matches
  let records = [];
  if (sample) records = SAMPLE(now.getTime());
  else if (env.DEMO_LOG) {
    const list = await env.DEMO_LOG.list({ prefix: 'atap:', limit: 1000 });
    records = (await Promise.all(list.keys.map((k) => env.DEMO_LOG.get(k.name, 'json')))).filter(Boolean);
  }
  const rows = digestRows(records, now.getTime());
  if (!rows.fresh.length && !rows.back.length) return 'quiet';
  if (!env.RESEND_API_KEY) return 'no-key';
  const mail = digestEmail(rows, now.getTime(), { sample, adminUrl: `${env.PUBLIC_URL || 'https://blueseatstudios.com'}/ta-demo/_admin?only=atap` });
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.NOTIFY_FROM || 'Blue Seat Studios <alerts@blueseatstudios.com>', to: DIGEST_TO, ...mail }),
  });
  return r.ok ? 'sent' : `send-failed:${r.status}`;
}
