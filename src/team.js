// A blind vote with no server. Each vote is one line of text, sealed with the voter's name,
// so any team chat can carry it.
import { unpack } from './check.js';
import { choices } from './engine.js';
import { levels, seal, sealCall, unseal, unsealCall } from './link.js';
import { study } from './study.js';
import { calls, opening, outcome } from './words.js';

// Chats change capitals, quotes and spaces, so only the letters and numbers in a name count.
const plain = name => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu, '');
const tidy = name => name.replace(/[:\s]+/g, ' ').trim().slice(0, 30).trim();
const salt = (id, name) => `${id}/${plain(tidy(name))}`;
export const named = name => plain(tidy(name)) !== '';

export function ballot(id, name, { choice, sure }) {
  const shut = unpack(id) ? sealCall : seal;
  return `Vote from ${tidy(name)}: ${shut(salt(id, name), choice, sure)}`;
}

// Pick the votes out of a pasted chat. Someone's last vote counts, and one that won't open is named.
export function count(id, text) {
  const [size, open] = unpack(id) ? [5, unsealCall] : [3, unseal];
  const votes = new Map();
  const odd = new Map();
  const again = new Set();
  for (const [, name, code] of text.matchAll(/Vote from\s+([^:\n]{1,40}):\s*([0-9a-z]+)/gi)) {
    const key = plain(name);
    const call = code.length === size && open(salt(id, name), code.toLowerCase());
    if (!call) odd.set(key, name.trim());
    else {
      const last = votes.get(key);
      if (last && (last.choice !== call.choice || last.sure !== call.sure)) again.add(last.name);
      votes.set(key, { name: name.trim(), ...call });
    }
  }
  for (const key of votes.keys()) odd.delete(key);
  return { votes: [...votes.values()], odd: [...odd.values()], again: [...again] };
}

export const feeling = (sure, real) => real ? `${sure}% sure the win holds` : levels[sure];

// Where everyone stands, and who should speak first.
export function talk(votes, names, real) {
  const sides = choices.map(choice => votes.filter(vote => vote.choice === choice))
    .filter(side => side.length).sort((a, b) => a.length - b.length);
  const [low, high] = [votes.reduce((a, b) => b.sure < a.sure ? b : a), votes.reduce((a, b) => b.sure > a.sure ? b : a)];
  const first = sides[0].reduce((a, b) => b.sure > a.sure ? b : a);
  const smaller = sides.length === 2 && sides[0].length < sides[1].length;
  return {
    headline: sides.length === 1 ? `You all chose “${names[first.choice].name}”.`
      : sides.length === 3 ? 'You’re split three ways.'
        : smaller && sides[0].length === 1 ? 'One of you sees it differently.'
          : `You’re split ${sides[1].length} to ${sides[0].length}.`,
    lede: real && high.sure - low.sure >= 30
      ? `${high.name} puts the odds that the win holds at ${high.sure}%. ${low.name} says ${low.sure}%. Start there. What does each of them know that the others don’t?`
      : sides.length === 1 ? 'Before you go with it, have one of you argue against it. What would have to be true for this to be the wrong call?'
        : `Start with ${first.name}, who chose “${names[first.choice].name}” and is ${feeling(first.sure, real).toLowerCase()}. `
          + (smaller ? 'Hear the smaller side out before anyone answers.' : 'Hear them out before anyone answers.'),
  };
}

// The votes against the best call, for a case that has an ending.
export function reveal(store, votes) {
  const { f, worth, actual } = study(store);
  const { best } = worth;
  const right = votes.filter(vote => vote.choice === best).length;
  const most = choices.find(choice => votes.filter(vote => vote.choice === choice).length > votes.length / 2);
  return {
    headline: `“${calls(store)[best].name}” was the best of the three${actual[best] < 0 ? ', and it still lost' : ''}.`,
    lede: `${opening(store, worth, best)} ${outcome(store, f, actual, best)}`,
    said: right === votes.length ? 'All of you picked it.'
      : `${right ? `${right} of ${votes.length}` : 'None of you'} picked it. ` + (most
        ? `Going with the majority would have got it ${most === best ? 'right' : 'wrong'}.` : 'There was no majority to go with.'),
  };
}
