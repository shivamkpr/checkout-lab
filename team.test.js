import test from 'node:test';
import assert from 'node:assert/strict';
import { list, openStore } from './src/cases.js';
import { example, pack } from './src/check.js';
import { options } from './src/checkwords.js';
import { choices } from './src/engine.js';
import { study } from './src/study.js';
import { ballot, count, named, reveal, talk } from './src/team.js';
import { calls } from './src/words.js';

const vote = (name, choice, sure) => ({ name, choice, sure });
const send = (id, votes) => votes.map(({ name, ...call }) => ballot(id, name, call));

test('votes come through whatever a chat does to them', () => {
  const cast = [vote('Priya', 'ship', 3), vote('Dev O’Brien', 'hold', 2), vote('Zoë K.', 'change', 0), vote('प्रिया', 'hold', 1)];
  const [priya, dev, zoe, hindi] = send('cod', cast);
  const chat = `
    Make this call on your own, then paste your sealed vote here. Don’t say what you picked.
    [12/31 12:40 PM] Priya S
    ${priya.toUpperCase().replace('VOTE FROM', 'Vote from')}
    [31/12/26, 12:41:07] Dev: ${dev.replace('’', "'")} 👍
    Zoe K  12:42 PM
    > ${zoe.replace(': ', ':  ')}.
    ${hindi}
    can someone vote from their phone?`;
  assert.deepEqual(count('cod', chat).votes.map(({ choice, sure }) => [choice, sure]), cast.map(({ choice, sure }) => [choice, sure]));
  assert.deepEqual(count('cod', chat).odd, []);
  assert.deepEqual(['Priya', '  ', ':', '👍'].map(named), [true, false, false, false]);
});

test('the last vote counts, and one that won’t open is named', () => {
  const lines = [...send('wait', [vote('Sam', 'ship', 1), vote('Ana', 'hold', 1), vote('sam', 'change', 2), vote('Ana', 'hold', 1)]),
    ballot('cod', 'Tom', { choice: 'ship', sure: 0 }), 'Vote from Lee: 7k', 'Vote from Kim: zzz', ballot('wait', 'Kim', { choice: 'hold', sure: 3 })];
  const { votes, odd, again } = count('wait', lines.join('\n'));
  assert.deepEqual(votes, [vote('sam', 'change', 2), vote('Ana', 'hold', 1), vote('Kim', 'hold', 3)]);
  assert.deepEqual(odd, ['Tom', 'Lee']);
  assert.deepEqual(again, ['Sam']);
});

test('a vote gives nothing away, even when two people agree', () => {
  for (const id of [...list.map(item => item.id), 'k3m9x', pack(example)]) {
    const all = ['Priya', 'Dev', 'Sam', 'Ana'].flatMap(name => choices.map(choice => ballot(id, name, { choice, sure: 2 }).split(': ')[1]));
    assert.equal(new Set(all).size, all.length, id);
    for (const code of all) assert.match(code, id.length > 7 ? /^[0-9a-z]{5}$/ : /^[0-9a-z]{3}$/);
  }
});

test('the page says where the team stands and who should go first', () => {
  const names = calls(openStore('cod'));
  const say = votes => talk(votes, names, false);
  assert.equal(say([vote('A', 'ship', 1), vote('B', 'ship', 3)]).headline, 'You all chose “Offer it to everyone”.');
  const one = say([vote('A', 'ship', 3), vote('B', 'ship', 3), vote('Dev', 'hold', 2)]);
  assert.equal(one.headline, 'One of you sees it differently.');
  assert.match(one.lede, /^Start with Dev, who chose “Keep it off” and is fairly sure\. Hear the smaller side out/);
  const two = say([vote('A', 'ship', 0), vote('B', 'ship', 1), vote('C', 'ship', 3), vote('D', 'change', 0), vote('E', 'change', 2)]);
  assert.equal(two.headline, 'You’re split 3 to 2.');
  assert.match(two.lede, /^Start with E,/);
  const even = say([vote('A', 'ship', 1), vote('B', 'hold', 1)]);
  assert.equal(even.headline, 'You’re split 1 to 1.');
  assert.doesNotMatch(even.lede, /smaller/);
  assert.equal(say(choices.map((choice, i) => vote('ABC'[i], choice, 1))).headline, 'You’re split three ways.');
});

test('on a real test the widest gap comes first', () => {
  const id = pack(example);
  const { votes } = count(id, send(id, [vote('Priya', 'ship', 90), vote('Dev', 'ship', 30), vote('Ana', 'ship', 60)]).join('\n'));
  assert.match(talk(votes, options(example), true).lede, /^Priya puts the odds that the win holds at 90%\. Dev says 30%\. Start there\./);
  assert.match(talk(votes.slice(2), options(example), true).lede, /argue against it/);
  assert.match(talk([vote('Priya', 'ship', 60), vote('Dev', 'hold', 50)], options(example), true).lede, /Start with Priya, who chose “Ship it” and is 60% sure the win holds\./);
});

test('the ending counts who got it and whether a majority would have', () => {
  for (const { id } of list) {
    const store = openStore(id);
    const { best } = study(store).worth;
    const other = choices.find(choice => choice !== best);
    const say = (...picked) => reveal(store, picked.map((choice, i) => vote('V' + i, choice, 1)));
    assert.equal(say(best, best).said, 'All of you picked it.');
    assert.equal(say(best, best, other).said, '2 of 3 picked it. Going with the majority would have got it right.');
    assert.equal(say(best, other, other).said, '1 of 3 picked it. Going with the majority would have got it wrong.');
    assert.equal(say(best, other).said, '1 of 2 picked it. There was no majority to go with.');
    assert.equal(say(other, other).said, 'None of you picked it. Going with the majority would have got it wrong.');
    assert.ok(say(best).headline.includes(calls(store)[best].name));
    assert.doesNotMatch(Object.values(say(best)).join(' '), /undefined|NaN|null/);
  }
});
