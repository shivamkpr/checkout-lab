// Links look like #one-tap or #k3m9x, plus three characters if they carry someone's call.
import { choices } from './engine.js';

export const alphabet = '0123456789abcdefghjkmnpqrstvwxyz';
export const levels = ['Guessing', 'Leaning', 'Fairly sure', 'Certain'];
export const chance = [0.35, 0.55, 0.75, 0.95]; // how often each should be right

export const number = text => [...text].reduce((sum, letter) => sum * 32 + alphabet.indexOf(letter), 0);

function hash(text) {
  let h = 2166136261;
  for (const letter of text) h = Math.imul(h ^ letter.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

// Scrambled so the link doesn't give the call away at a glance. It's a courtesy, not a lock.
const mask = id => hash('mask' + id) % 32768;
const check = (id, value) => hash(id + '/' + value) % 2730;

export function seal(id, choice, sure) {
  const value = choices.indexOf(choice) * levels.length + sure;
  const code = (value + 12 * check(id, value)) ^ mask(id);
  return [10, 5, 0].map(shift => alphabet[(code >> shift) & 31]).join('');
}

export function unseal(id, text) {
  const code = number(text) ^ mask(id);
  const value = code % 12;
  if (Math.floor(code / 12) !== check(id, value)) return null;
  return { choice: choices[Math.floor(value / levels.length)], sure: value % levels.length };
}

// The same idea for a call on a real test, where the confidence runs from 5% to 95%,
// and for the result, once someone has it.
const wide = 32 ** 5;
const cover = text => (hash('cover' + text) * 7 + hash('more' + text)) % wide;

function wrap(text, value, room) {
  const spare = Math.floor(wide / room);
  const code = (value + room * (hash(text + '/' + value) % spare) + cover(text)) % wide;
  return [4, 3, 2, 1, 0].map(place => alphabet[Math.floor(code / 32 ** place) % 32]).join('');
}

function unwrap(text, sealed, room) {
  if (!/^[0-9a-hjkmnp-tv-z]{5}$/.test(sealed)) return null;
  const code = (number(sealed) - cover(text) + wide) % wide;
  const value = code % room;
  return Math.floor(code / room) === hash(text + '/' + value) % Math.floor(wide / room) ? value : null;
}

export const sealCall = (text, choice, sure) => wrap(text, choices.indexOf(choice) * 21 + Math.round(sure / 5), 63);
export function unsealCall(text, sealed = '') {
  const value = unwrap(text, sealed, 63);
  return value === null ? null : { choice: choices[Math.floor(value / 21)], sure: 5 * (value % 21) };
}
export const sealResult = (text, back) => wrap('end' + text, Math.round(back * 10), 1001);
export function unsealResult(text, sealed = '') {
  const value = unwrap('end' + text, sealed, 1001);
  return value === null ? null : value / 10;
}

export function read(hash) {
  const text = hash.replace(/^#/, '').toLowerCase();
  const [, id = 'one-tap', sealed] = text.match(/^(one-tap|orders|wait|winners|cod|analyst|[0-9a-hjkmnp-tv-z]{5})(?:-([0-9a-hjkmnp-tv-z]{3}))?$/) || [];
  return { id, theirs: sealed ? unseal(id, sealed) : null };
}

export const known = id => read(id).id === id;
