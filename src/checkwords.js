// Everything the page says about a real test.
import { calibration, isExample, kinds, review, scored } from './check.js';
import { brand } from './brand.js';
import { cents, count, dated, dollars, loose, percent, rough, tenth } from './format.js';

const capital = text => text[0].toUpperCase() + text.slice(1);
const points = value => tenth(100 * value);
export const fixed = value => percent(value).replace(/^(−?\d+)%$/, '$1.0%');
// Near a limit, one decimal can make two different rates look the same.
export function against(a, b) {
  let digits = 1;
  while (digits < 3 && percent(a, digits) === percent(b, digits) && Math.abs(a - b) > 1e-6) digits++;
  return digits === 1 ? [fixed(a), fixed(b)] : [percent(a, digits), percent(b, digits)];
}
export const amount = (test, value, plus) => dollars(rough(value), plus, test.currency);
export const callIt = test => test.name || (isExample(test) ? 'The example' : 'Your test');
export const options = test => ({
  ship: { name: 'Ship it', detail: 'Everyone gets the new version.' },
  hold: { name: 'Hold', detail: `Keep the old version until the ${kinds[test.kind].many} are in.` },
  change: { name: 'Change it', detail: 'Fix what worries you and test it again.' },
});

export function reading(test) {
  const r = review(test);
  const { many, one } = kinds[test.kind];
  const [limit, usual] = against(r.limit, r.usual);
  const more = Math.abs(100 * r.lift);
  const orders = `${tenth(more)} ${r.lift < 0 ? 'fewer' : 'more'} orders per 100 people`;
  const range = `The 95% range is ${points(r.low)} to ${points(r.high)}.`;
  const month = `${amount(test, Math.abs(r.profit(r.usual)), false)} a month`;
  const odds = r.split.chance < 1e-6 ? 'less than once in a million tests' : `about once in ${count(Math.round(1 / r.split.chance / 100) * 100)} tests`;
  const head = {
    split: ['Don’t trust this result yet.',
      `An even split should put about the same number of people in each version. Yours has ${count(test.a.people)} and ${count(test.b.people)}. Chance does that ${odds}, so something is dropping people from one side. Find out what before you read anything else.`],
    unprofitable: [`You lose money on orders at your normal ${one} rate.`,
      `An order earns ${cents(test.earn, test.currency)}, but with ${usual} ${many} the average one loses money. More orders would lose more of it.`],
    lost: ['The new version didn’t win.',
      r.lift ? `It took ${orders}. ${range} There’s no win here to protect.` : `Both took the same number of orders. ${range}`],
    unclear: ['It’s not clear that this won.',
      `It took ${orders}, but the 95% range runs from ${points(r.low)} to ${points(r.high)}, so it could be doing nothing or worse. If the win is real, it survives ${many} up to ${limit}.`],
    won: [`This win survives ${many} up to ${limit}. You’re at ${usual}.`,
      `If ${many} stay where they are, it’s worth about ${month}. Past ${limit}, you’d earn more from the old version.`],
  }[r.state];
  return {
    r, headline: head[0], lede: head[1],
    rows: [
      {
        label: 'People in each version', old: count(test.a.people), tap: count(test.b.people),
        note: r.split.off ? 'This isn’t an even split' : test.uneven ? 'Split unevenly on purpose' : 'Close enough to an even split',
        how: r.split.off ? 'The usual causes are redirects, bots, or logging that fails on one version. If you meant to split them unevenly, say so next to the numbers.'
          : test.uneven ? 'So this can’t tell whether one version lost people before you counted them. Check that against the split you planned.'
            : 'If one version was losing people before you counted them, this is where it would show.',
      },
      {
        label: 'Orders per 100 people', old: points(r.rate.a), tap: points(r.rate.b),
        how: `${count(test.a.orders)} of ${count(test.a.people)} and ${count(test.b.orders)} of ${count(test.b.people)}. That’s ${tenth(more)} points ${r.lift < 0 ? 'fewer' : 'more'}. ${range}`,
      },
      {
        label: `${capital(many)} per 100 orders`, old: tenth(100 * r.usual), tap: r.lift > 0 && r.limit > 0 ? '≤ ' + limit.replace('%', '') : '–',
        note: 'Your normal rate, and the most this win can afford',
        how: `Every extra ${one} wipes out ${cents(r.swing, test.currency)}: the ${cents(test.earn, test.currency)} the order would have earned plus the ${cents(test.cost, test.currency)} it costs you. `
          + `Across the 95% range, the limit is somewhere from ${fixed(Math.max(0, r.limits[0]))} to ${fixed(Math.max(0, r.limits[1]))}.`,
      },
    ],
    weeks: r.fullWeeks ? '' : `It ran ${test.days} days, which isn’t a whole number of weeks. Some weekdays count twice, so the result leans toward how people shop on those days.`,
  };
}

export const worth = (test, back) => {
  const value = review(test).profit(back);
  const about = rough(value);
  return about ? `${amount(test, Math.abs(value), false)} a month ${about > 0 ? 'better' : 'worse'} than the old version` : 'About the same as the old version';
};

export function changeMind(test, choice) {
  const { many } = kinds[test.kind];
  const limit = fixed(review(test).limit);
  return {
    ship: `If ${many} settle above ${limit}, turn it off.`,
    hold: `If ${many} settle at ${limit} or less, ship it.`,
    change: `If ${many} settle at ${limit} or less, it pays without the change.`,
  }[choice];
}

export const forecast = (test, sure) => `${sure}% sure that ${kinds[test.kind].many} end up at ${fixed(review(test).limit)} or less.`;

/* ---------- One saved call ---------- */

export function note(call) {
  const { test, choice, sure, why, made, due, result } = call;
  const { r, rows } = reading(test);
  const { many } = kinds[test.kind];
  const { name, detail } = options(test)[choice];
  const sections = [
    { title: 'The call', lines: [`${name}. ${detail}`, capital(forecast(test, sure))] },
    {
      title: 'What we knew',
      lines: [
        `The new version took ${points(r.rate.b)} orders per 100 people, against ${points(r.rate.a)}. The 95% range for the gap is ${points(r.low)} to ${points(r.high)} points.`,
        `${count(test.a.people)} and ${count(test.b.people)} people over ${test.days} days. ${r.split.off ? 'The split was off.' : test.uneven ? 'The split was uneven on purpose.' : 'The split was even.'}`,
        `An order earns ${cents(test.earn, test.currency)}. A ${kinds[test.kind].one} costs ${cents(test.cost, test.currency)}. ${fixed(r.usual)} is normal.`,
      ],
    },
    {
      title: 'What the win can afford',
      lines: [
        r.limit > r.usual ? `${capital(many)} up to ${fixed(r.limit)}. ${rows[2].how}` : 'Nothing. It has no win to spend.',
        `At the normal rate: ${worth(test, r.usual)}.`,
      ],
    },
    { title: 'What would change this', lines: [why, `Look again on ${dated(due)}.`] },
  ];
  if (result) sections.push({ title: 'What happened', lines: [ending(call).lede] });
  return {
    heading: `${callIt(test)}: ${name.toLowerCase()}`,
    summary: `Decided ${dated(made)}. ${isExample(test) ? 'These are the example numbers, not a real test.' : 'The numbers were typed in by whoever ran the test.'}`,
    sections,
  };
}

export function text(call) {
  const { heading, summary, sections } = note(call);
  return loose([`# ${heading}`, '', summary, '',
    ...sections.flatMap(({ title, lines }) => [`## ${title}`, ...lines.map(line => `- ${line}`), '']),
    `Made with ${brand}.`, ''].join('\n'));
}

const past = { ship: 'You shipped it.', hold: 'You held.', change: 'You changed it.' };

export function ending(call) {
  const { test, choice, sure, result } = call;
  const r = review(test);
  const { many } = kinds[test.kind];
  const back = result.back / 100;
  const [end, limit] = against(back, r.limit);
  const { held, right } = scored(call);
  const value = r.profit(back);
  const start = rough(r.profit(r.usual));
  const finish = rough(value);
  const say = plus => amount(test, plus, false);
  return {
    held, right,
    headline: held ? `The win held. ${capital(many)} came in at ${end}.` : `The win didn’t hold. ${capital(many)} came in at ${end}.`,
    lede: `The limit was ${limit}. ${past[choice]} ` + (finish === 0 ? 'The new version earns about the same as the old one.'
      : `At ${end}, the new version ${finish > 0 ? 'earns' : 'loses'} about ${say(Math.abs(value))} a month ${finish > 0 ? 'more than' : 'against'} the old one.`),
    said: `You were ${sure}% sure ${many} would stay at the limit or under. `
      + (sure === 50 ? 'That was a coin flip.' : right ? 'That’s the way it went.' : 'It went the other way.'),
    sums: [['At your normal rate', start], [`What ${many} changed`, finish - start], ['What happened', finish]]
      .map(([label, value]) => [label, dollars(value, true, test.currency)]),
  };
}

export function pattern(list) {
  const c = calibration(list);
  if (!c) return null;
  const said = percent(c.said, 0);
  const got = percent(c.share, 0);
  return {
    ...c,
    headline: c.done === 1 ? (c.right ? 'It went the way you said.' : 'It didn’t go the way you said.') : { early: `${c.right} of ${c.done} went the way you said.`, over: 'You’re less right than you feel.', under: 'You’re right more than you think.', fits: 'Your confidence is about right.' }[c.pattern],
    lede: c.pattern === 'early' ? `You were ${said} sure${c.done > 1 ? ' on average' : ''}. It takes about 20 finished calls before that says much about your judgment.`
      : `On average you were ${said} sure, and you were right ${got} of the time. ` + {
      over: 'That gap is too big to be bad luck. When you feel sure, say a lower number.',
      under: 'That gap is too big to be good luck. You can afford to commit sooner.',
      fits: 'Any gap between them is small enough to be luck.',
      }[c.pattern],
  };
}

export const theirCall = (theirs, choice) => {
  const did = { ship: 'would ship it', hold: 'would hold', change: 'would change it' }[theirs.choice];
  return `Your colleague ${theirs.choice === choice ? 'made the same call' : did}, and put the odds that the win holds at ${theirs.sure}%.`;
};
