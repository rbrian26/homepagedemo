import { onRequest } from '../functions/ta-demo/_middleware.js';
import assert from 'node:assert';

const store = new Map();
const env = {
  SESSION_SECRET: 'testsecret', ADMIN_KEY: 'adm',
  TA_DEMO_USERS: JSON.stringify([{ pw: 'maple-river-42', name: 'Chris Reite', org: 'Penn State' }, { pw: 'old-one-11', name: 'Old', org: 'X', expires: '2020-01-01' }]),
  DEMO_LOG: { put: async (k, v) => store.set(k, v), delete: async (k) => store.delete(k), list: async ({ prefix } = {}) => ({ keys: [...store.keys()].filter((k) => !prefix || k.startsWith(prefix)).map((name) => ({ name })) }), get: async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null) },
};
const run = (path, init = {}) => onRequest({ request: new Request('https://x.test' + path, init), env, waitUntil: () => {}, next: async () => new Response('PROTECTED') });
const form = (o) => ({ method: 'POST', body: new URLSearchParams(o) });

let r = await run('/ta-demo/logo.png'); assert.equal(await r.text(), 'PROTECTED');
r = await run('/ta-demo/'); assert.equal(r.status, 200); assert.ok((await r.text()).includes('Your password'), 'login page when anonymous');
r = await run('/ta-demo/index.html'); assert.equal(r.status, 401, 'static asset blocked');
r = await run('/ta-demo/_login', form({ pw: 'wrong' })); assert.equal(r.status, 401);
r = await run('/ta-demo/_login', form({ pw: 'old-one-11' })); assert.equal(r.status, 401, 'expired');
r = await run('/ta-demo/_login', form({ pw: ' Maple-River-42 ' })); assert.equal(r.status, 303);
const cookie = r.headers.get('Set-Cookie').split(';')[0];
r = await run('/ta-demo/', { headers: { Cookie: cookie } }); assert.equal(await r.text(), 'PROTECTED');
r = await run('/ta-demo/_me', { headers: { Cookie: cookie } }); assert.equal((await r.json()).name, 'Chris Reite');
r = await run('/ta-demo/', { headers: { Cookie: cookie.slice(0, -2) + 'xx' } }); assert.ok((await r.text()).includes('Your password'), 'tampered cookie rejected');
r = await run('/ta-demo/_event', { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'play', detail: 'Series: V1' }) }); assert.equal(r.status, 200);
r = await run('/ta-demo/_event', { method: 'POST', body: '{}' }); assert.equal(r.status, 401, 'event needs session');
r = await run('/ta-demo/_request', form({ name: 'Pat', email: 'pat@u.edu', org: 'U' })); assert.equal(r.status, 200);
r = await run('/ta-demo/_request', form({ name: 'Bot', email: 'b@u.edu', org: 'U', website: 'spam' })); assert.equal(r.status, 400);
r = await run('/ta-demo/_admin?key=nope'); assert.equal(r.status, 401);
r = await run('/ta-demo/_admin?key=adm'); const t = await r.text(); assert.ok(t.includes('Chris Reite') && t.includes('Series: V1') && t.includes('pat@u.edu'));
r = await run('/ta-demo/_admin?key=adm&format=csv'); assert.ok((await r.text()).startsWith('time,type'));

// --- admin-created logins
const adm = (o) => run('/ta-demo/_admin', form({ key: 'adm', ...o }));
r = await run('/ta-demo/_admin', form({ key: 'nope', action: 'add', name: 'X', org: 'Y' })); assert.equal(r.status, 401, 'admin POST needs key');
r = await adm({ action: 'add', name: 'Dana Lee', org: 'State U', email: 'dana@state.edu' }); assert.equal(r.status, 303);
const id = new URL(r.headers.get('Location'), 'https://x.test').searchParams.get('created');
const rec = JSON.parse(store.get('user:' + id)); assert.ok(/^[a-z]+-[a-z]+-[a-z]+-\d\d$/.test(rec.pw));
r = await run(`/ta-demo/_admin?key=adm&created=${id}`); const t2 = await r.text(); assert.ok(t2.includes(rec.pw) && t2.includes('Dana Lee') && t2.includes('Active') && t2.includes('https://blueseatstudios.com/ta-demo/') && !t2.includes('x.test/ta-demo/'), 'invite shown with real domain');
r = await run('/ta-demo/_login', form({ pw: rec.pw.toUpperCase() })); assert.equal(r.status, 303, 'admin-made login works');
const c2 = r.headers.get('Set-Cookie').split(';')[0];
r = await run('/ta-demo/', { headers: { Cookie: c2 } }); assert.equal(await r.text(), 'PROTECTED');
await adm({ action: 'revoke', id });
r = await run('/ta-demo/', { headers: { Cookie: c2 } }); assert.equal(r.status, 401, 'revoked session cut off');
r = await run('/ta-demo/_login', form({ pw: rec.pw })); assert.equal(r.status, 401, 'revoked cannot sign in');
await adm({ action: 'restore', id });
r = await run('/ta-demo/_login', form({ pw: rec.pw })); assert.equal(r.status, 303, 'restored');
await adm({ action: 'expires', id, expires: '2020-01-01' });
r = await run('/ta-demo/_login', form({ pw: rec.pw })); assert.equal(r.status, 401, 'expired');
await adm({ action: 'delete', id }); assert.ok(!store.has('user:' + id));
r = await adm({ action: 'add', name: '', org: '' }); assert.ok(r.headers.get('Location').includes('err='));
// --- rate limit
const bad = () => run('/ta-demo/_login', { method: 'POST', headers: { 'CF-Connecting-IP': '9.9.9.9' }, body: new URLSearchParams({ pw: 'nope' }) });
for (let i = 0; i < 10; i++) assert.equal((await bad()).status, 401);
assert.equal((await bad()).status, 429, 'locked after 10 failures');
r = await run('/ta-demo/_login', { method: 'POST', headers: { 'CF-Connecting-IP': '8.8.8.8' }, body: new URLSearchParams({ pw: 'maple-river-42' }) }); assert.equal(r.status, 303, 'other IPs unaffected');

// --- ATAP conference entry
const tick = () => new Promise((res) => setTimeout(res, 20)); // lets waitUntil work finish
const atapRec = () => { const k = [...store.keys()].find((x) => x.startsWith('atap:')); return k && JSON.parse(store.get(k)); };
r = await run('/ta-demo/atap'); assert.equal(r.status, 200); const t0 = await r.text(); assert.ok(t0.includes('Thanks for stopping by!') && t0.includes('Start watching'), 'ATAP page is public');
r = await run('/ta-demo/atap', form({ name: 'Sam Ortiz', org: 'Metro College', email: '' })); assert.equal(r.status, 400, 'email required');
r = await run('/ta-demo/atap', form({ name: 'Bot', org: 'X', email: 'b@x.edu', website: 'spam' })); assert.equal(r.status, 400, 'honeypot');
r = await run('/ta-demo/atap', form({ name: 'Sam Ortiz', org: 'Metro College', email: ' Sam@Metro.edu ' })); assert.equal(r.status, 303); assert.equal(r.headers.get('Location'), '/ta-demo/');
const ac = r.headers.get('Set-Cookie').split(';')[0];
assert.ok(Number(/Max-Age=(\d+)/.exec(r.headers.get('Set-Cookie'))[1]) > 14 * 86400, 'remembered on this device beyond the 14-day password session');
r = await run('/ta-demo/', { headers: { Cookie: ac } }); assert.equal(await r.text(), 'PROTECTED', 'instant access'); await tick();
let a = atapRec(); assert.equal(a.email, 'sam@metro.edu'); assert.equal(a.visits, 1); assert.equal(a.name, 'Sam Ortiz');
r = await run('/ta-demo/', { headers: { Cookie: ac } }); await tick(); assert.equal(atapRec().visits, 1, 'same visit within 30 minutes');
r = await run('/ta-demo/atap', { headers: { Cookie: ac } }); assert.equal(r.status, 303, 'remembered device skips the form');
r = await run('/ta-demo/_progress', { method: 'POST', headers: { Cookie: ac }, body: JSON.stringify({ video: 'Series: Intro', pct: 50 }) }); assert.equal(r.status, 200);
r = await run('/ta-demo/_progress', { method: 'POST', headers: { Cookie: ac }, body: JSON.stringify({ video: 'Series: Intro', pct: 25 }) });
assert.equal(atapRec().videos['Series: Intro'].pct, 50, 'keeps the furthest point');
r = await run('/ta-demo/_event', { method: 'POST', headers: { Cookie: ac }, body: JSON.stringify({ type: 'play', detail: 'Series: Intro' }) }); assert.equal(r.status, 200);
a = atapRec(); a.last = new Date(Date.now() - 3600e3).toISOString(); store.set([...store.keys()].find((x) => x.startsWith('atap:')), JSON.stringify(a));
r = await run('/ta-demo/atap', form({ name: 'Sam Ortiz', org: 'Metro College', email: 'sam@metro.edu' })); const ac2 = r.headers.get('Set-Cookie').split(';')[0];
r = await run('/ta-demo/', { headers: { Cookie: ac2 } }); await tick();
assert.equal([...store.keys()].filter((x) => x.startsWith('atap:')).length, 1, 'same email, one record'); assert.equal(atapRec().visits, 2, 'return visit counted'); assert.equal(atapRec().videos['Series: Intro'].pct, 50, 'history kept');
r = await run('/ta-demo/_progress', { method: 'POST', headers: { Cookie: cookie }, body: JSON.stringify({ video: 'Series: Intro', pct: 100 }) }); assert.equal(r.status, 200);
assert.equal([...store.keys()].filter((x) => x.startsWith('atap:')).length, 1, 'regular logins are not stored as ATAP');
r = await run('/ta-demo/_progress', { method: 'POST', body: '{}' }); assert.equal(r.status, 401, 'progress needs a session');
r = await run('/ta-demo/_admin?key=adm'); let t3 = await r.text();
assert.ok(t3.includes('ATAP visitors') && t3.includes('sam@metro.edu') && t3.includes('Series: Intro <b>50%</b>') && t3.includes('Add a person'), 'ATAP table on admin');
r = await run('/ta-demo/_admin?key=adm&only=atap&sort=visits'); t3 = await r.text();
assert.ok(t3.includes('sam@metro.edu') && !t3.includes('Add a person') && !t3.includes('Chris Reite') && t3.includes('<b>Most visits</b>'), 'ATAP-only view');
r = await run('/ta-demo/_admin', form({ key: 'nope', action: 'atap-delete', id: atapRec() && [...store.keys()].find((x) => x.startsWith('atap:')).slice(5) })); assert.equal(r.status, 401);
env.ATAP_END = '2020-01-01T00:00:00Z';
r = await run('/ta-demo/atap'); assert.ok((await r.text()).includes('ended on March 31, 2027'), 'friendly note after the end date');
r = await run('/ta-demo/', { headers: { Cookie: ac2 } }); assert.equal(r.status, 401); assert.ok((await r.text()).includes('Request access'), 'expired ATAP session sees the note');
r = await run('/ta-demo/', { headers: { Cookie: cookie } }); assert.equal(await r.text(), 'PROTECTED', 'regular logins unaffected by ATAP end');
delete env.ATAP_END;
r = await run('/ta-demo/_admin', form({ key: 'adm', action: 'atap-delete', id: [...store.keys()].find((x) => x.startsWith('atap:')).slice(5) })); assert.equal(r.status, 303); assert.ok(!atapRec(), 'removed');
console.log('all middleware tests passed');
