import assert from 'node:assert/strict';
import test from 'node:test';
import { site } from './src/brand.js';
import { list, openStore } from './src/cases.js';
import { example, pack } from './src/check.js';
import { doors, linkTo } from './src/doors.js';

test('a shared link goes through the page with the right preview, and keeps everything after the #', () => {
  const real = pack({ ...example, name: 'Cod/team rule' });
  const through = {
    '#cod-7k2': 'cod/', '#orders-7k2': 'orders/', '#one-tap-7k2': '', '#k3m9x-7k2': '',
    '#vote/winners': 'winners/', '#vote/one-tap': '', '#vote/k3m9x': '', ['#vote/' + real]: 'team/',
    [`#check/${real}/abcde`]: 'check/', '#rule/95/5000': 'rule/', '#calls/ab12': '',
  };
  for (const [hash, door] of Object.entries(through)) {
    globalThis.location = new URL(site + '#one-tap');
    assert.equal(linkTo(hash), site + door + hash);
    globalThis.location = new URL('http://localhost:4173/index.html#cod');
    assert.equal(linkTo(hash), 'http://localhost:4173/index.html' + hash, 'a copy links to itself');
    globalThis.location = new URL('file:///C:/index.html');
    assert.equal(linkTo(hash), site + door + hash, 'a downloaded copy links to the published page');
  }
});

test('the previews describe the cases as they are', () => {
  for (const { id, title, line } of list.slice(1)) {
    const said = [openStore(id).headline, title, line].join(' ');
    for (const number of (doors[id].title + doors[id].summary).match(/\d[\d,]*%?/g) || []) assert.ok(said.includes(number), `${id}: ${number}`);
  }
});
