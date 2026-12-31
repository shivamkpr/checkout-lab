import assert from 'node:assert/strict';
import test from 'node:test';
import { setTimeout as wait } from 'node:timers/promises';
import { site } from './src/brand.js';
import { arrive, counted, leave, reached } from './src/opening.js';

class Shelf {
  getItem(key) { return this[key] ?? null; }
  setItem(key, value) { this[key] = value; }
  removeItem(key) { delete this[key]; }
}
const on = { key: 'phc_abc123', host: 'https://eu.i.posthog.com' };
let asked, sent;

// A first visit to the published page, with the experiment switched on, except for what's passed in.
function visit({ address = site, browser = {}, kept = {}, setting = async () => on } = {}) {
  [asked, sent] = [0, []];
  globalThis.location = new URL(address);
  globalThis.localStorage = Object.assign(new Shelf(), kept);
  Object.defineProperty(globalThis, 'navigator', { value: browser, configurable: true });
  globalThis.fetch = async (url, { body, signal } = {}) => {
    if (body) return sent.push({ url, ...JSON.parse(body) });
    asked += 1;
    assert.equal(url, site + 'measure.json');
    return { json: () => new Promise((done, stop) => {
      signal.addEventListener('abort', () => stop(signal.reason));
      setting().then(done, stop);
    }) };
  };
  return arrive();
}

test('nobody is counted unless it’s switched on, and it’s their first look at the first case', async () => {
  const uncounted = {
    'no key yet': { setting: async () => ({ ...on, key: '' }) },
    'a personal key pasted by mistake': { setting: async () => ({ ...on, key: 'phx_secret' }) },
    'a host that isn’t one': { setting: async () => ({ ...on, host: 'http://example.com' }) },
    'a missing or broken file': { setting: async () => { throw new SyntaxError(); } },
    'a file that never arrives': { setting: async () => { throw new DOMException('', 'TimeoutError'); } },
    'someone else’s copy': { address: 'https://example.github.io/checkout-lab/' },
    'a copy on this computer': { address: 'file:///C:/index.html' },
    'another case': { address: site + '#cod' },
    'a colleague’s call': { address: site + '#call/abc' },
    'a voter': { address: site + '#vote/one-tap' },
    'a tester': { address: site + '#hello/Priya' },
    'a browser that asks not to be tracked': { browser: { doNotTrack: '1' } },
    'a browser that asks not to be shared': { browser: { globalPrivacyControl: true } },
    'a robot': { browser: { webdriver: true } },
    'someone who’s been here': { kept: { 'ship-or-hold.log': '[]' } },
  };
  for (const [who, part] of Object.entries(uncounted)) {
    assert.equal(await visit(part), 'decision', who);
    await reached('one-tap');
    assert.deepEqual([sent, counted()], [[], null], who);
    assert.equal(asked, part.setting ? 1 : 0, who);
  }
  await visit();
  globalThis.localStorage = null;
  sent = [];
  assert.equal(await arrive(), 'decision', 'no storage');
  assert.deepEqual(sent, [], 'no storage');
});

test('a slow connection can’t hold up the opening or lose a finish', async () => {
  const slow = async () => { await wait(800); return on; };
  assert.equal(await visit({ setting: slow }), 'decision');
  assert.deepEqual([sent, counted()], [[], null]);

  let asks = 0;
  await visit({ setting: () => asks++ ? slow() : Promise.resolve(on) });
  await reached('one-tap');
  assert.deepEqual(sent.map(({ event }) => event), ['opened', 'finished']);
});

test('a new visitor is counted once for opening it and once for finishing it', async context => {
  context.mock.timers.enable({ apis: ['Date'] });
  const seen = new Set();
  for (let i = 0; i < 40; i += 1) {
    const version = await visit();
    seen.add(version);
    assert.equal(await arrive(), version, 'a reload shows the same opening');
    await reached('cod');
    await reached('one-tap');
    await reached('one-tap');
    assert.deepEqual(sent.map(({ url, event, api_key }) => [url, event, api_key]),
      [['https://eu.i.posthog.com/i/v0/e/', 'opened', on.key], ['https://eu.i.posthog.com/i/v0/e/', 'finished', on.key]]);
    assert.notEqual(sent[0].distinct_id, sent[1].distinct_id, 'the two can’t be matched up');
    for (const { url, event, api_key, distinct_id, properties, ...rest } of sent) {
      assert.deepEqual([rest, properties], [{}, { version, $process_person_profile: false, $geoip_disable: true }], 'and nothing else is sent');
    }
  }
  assert.deepEqual([...seen].sort(), ['decision', 'explanation']);

  await visit();
  leave();
  await reached('one-tap');
  assert.equal(sent.length, 1, 'nothing more after “Don’t count me”');

  await visit();
  context.mock.timers.tick(864e5);
  await reached('one-tap');
  assert.equal(sent.length, 1, 'a finish the next day is too late');
});
