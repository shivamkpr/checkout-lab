// The one-page note you'd send after making the call.
import { choices } from './engine.js';
import { about, cents, percent, tenth } from './format.js';
import { chance, levels } from './link.js';
import { flagship } from './stores.js';
import { study } from './study.js';
import { calls, doing, equation, outcome, spread } from './words.js';
import { brand } from './brand.js';

export function record(store, choice, sure) {
  const { f, worth, actual } = study(store);
  const names = calls(store);
  const { name, detail } = names[choice];
  const limit = percent(f.afford);
  const { bet, luck, result } = equation(worth, actual, choice);
  const sections = [
    {
      title: 'The call',
      lines: [`${name}. ${detail}`, `${levels[sure]} (${percent(chance[sure], 0)}) that it’s the best of the three.`],
    },
    {
      title: 'What we knew',
      lines: [
        `One-tap took ${tenth(100 * f.rate.tap)} orders per 100 carts, against ${tenth(100 * f.rate.old)}. The 95% range for the gap is ${tenth(100 * f.low)} to ${tenth(100 * f.high)} points.`,
        `${percent(f.soFar.tap)} of one-tap orders were already back, against ${percent(f.soFar.old)}. About ${percent(f.landed, 0)} of returns had had time to arrive.`,
        `A kept order earns ${cents(f.money.keep)}. A returned one costs ${cents(f.money.lose)}.`,
      ],
    },
    {
      title: 'What each call was worth that day',
      lines: choices.map(key => `${names[key].name}: ${about(worth[key].value)}. Nine in ten futures: ${spread(worth[key])}.`),
    },
    {
      title: 'What would change this',
      lines: [
        {
          ship: `If one-tap returns settle above ${limit}, turn it off.`,
          hold: `If one-tap returns settle at ${limit} or less, ship it.`,
          change: `If one-tap returns settle at ${limit} or less, it pays without the undo.`,
        }[choice] + ` The usual rate is ${percent(store.usual)}, and the early count points to ${percent(worth.returns)}.`,
        `Look again on day ${store.hold}, when about ${percent(f.landedAfterHold, 0)} of the test’s returns are in.`,
      ],
    },
    {
      title: 'What happened',
      lines: [outcome(store, f, actual, choice), `${bet} for the bet, ${luck} for luck: ${result}.`],
    },
  ];
  return {
    heading: `One-tap checkout: ${name.toLowerCase()}`,
    shop: `${store === flagship ? 'Side B Records' : 'A record shop'}, selling ${store.record} (${store.format}) at $${store.money.price}. Invented, like every number here.`,
    summary: `On the day, ${doing[choice]} was worth about ${about(worth[choice].value)} against keeping the old checkout.`,
    sections,
  };
}

export function markdown(note, link) {
  return [
    `# ${note.heading}`, '', note.shop, '', note.summary, '',
    ...note.sections.flatMap(section => [`## ${section.title}`, ...section.lines.map(line => `- ${line}`), '']),
    `Made with ${brand}: ${link}`, '',
  ].join('\n');
}
