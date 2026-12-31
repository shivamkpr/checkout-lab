// One experiment on the page itself. Do more people finish the first case when it opens with the decision,
// or with a short explanation? It runs only on the published page, and only while measure.json holds a key.
// The plan, the stopping rule and everything it sends are in EVIDENCE.md.
import { site } from './brand.js';
import { store } from './saved.js';

const key = 'ship-or-hold.opening';
const day = 864e5;
export const versions = ['decision', 'explanation'];

// Only people seeing the first case for the first time. Not testers, voters or anyone sent a colleague's call,
// and nobody whose browser asks not to be counted.
function eligible() {
  const { origin, pathname, hash } = location;
  const { webdriver, globalPrivacyControl, doNotTrack } = navigator;
  return origin + pathname === site && ['', '#', '#one-tap'].includes(hash)
    && !webdriver && !globalPrivacyControl && doNotTrack !== '1'
    && !Object.keys(localStorage).some(name => name.startsWith('ship-or-hold.'));
}

async function setting(limit) {
  const answer = await fetch(site + 'measure.json', { cache: 'no-cache', signal: AbortSignal.timeout(limit) });
  const { key, host } = await answer.json();
  return /^phc_\w+$/.test(key) && /^https:\/\/[\w.]+$/.test(host) ? { key, host } : null;
}

// Each message gets its own random ID, so the two can't be matched up or traced to anyone.
function send({ key, host }, event, version) {
  fetch(host + '/i/v0/e/', {
    method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ api_key: key, event, distinct_id: crypto.randomUUID(),
      properties: { version, $process_person_profile: false, $geoip_disable: true } }),
  }).catch(() => {});
}

// Which opening to show. Anything going wrong means the usual one, uncounted.
export async function arrive() {
  const [usual] = versions;
  const last = store(key);
  if (versions.includes(last?.version)) return last.version;
  try {
    const on = eligible() && await setting(600);
    if (!on) return usual;
    const version = versions[Math.floor(versions.length * Math.random())];
    if (!store(key, { version, at: Date.now() })) return usual;
    send(on, 'opened', version);
    return version;
  } catch { return usual; }
}

// Only the first day counts, so this is also when the footer stops mentioning it.
export function counted() {
  const last = store(key);
  return last && !last.off && Date.now() - last.at < day ? last : null;
}
export const leave = () => store(key, { ...store(key), off: true });

export async function reached(id) {
  const last = id === 'one-tap' && counted();
  if (!last || last.done) return;
  store(key, { ...last, done: true });
  try {
    const on = await setting(20000); // The opening couldn't wait this long. Nothing's waiting now.
    if (on) send(on, 'finished', last.version);
  } catch { /* It isn't worth a retry. */ }
}
