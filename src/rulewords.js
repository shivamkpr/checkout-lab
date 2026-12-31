// Everything the page says about a ship rule.
import { best, shop } from './rule.js';
import { count, dollars, percent, rough, tenth } from './format.js';

const some = value => value < 0.05 ? '0' : value < 0.95 ? tenth(value) : count(value);
const share = value => percent(Math.max(0, value), 0);

export const barName = bar => bar ? `${bar}%` : 'Any gain';
export const lookName = { once: 'Once, at the end', daily: 'Every day, and ship as soon as it passes' };

export function ruleName({ bar, look }) {
  if (look === 'daily') return `Shipping on the first day it ${bar ? `hits ${bar}% confidence` : 'looks better'}`;
  return bar ? `Waiting for ${bar}% confidence` : 'Shipping anything that looks better';
}

// A tenth of a point is a lot of money in a big shop, so keep two decimals below one.
const gain = value => value < 0.995 ? value.toFixed(2) : tenth(value);

export function ruleReading(rule, result) {
  const place = shop(rule.test);
  const target = best(rule, place);
  const { yours, best: top } = result;
  const cost = dollars(rule.cost, false, place.currency);
  const free = target.least < 0.005;
  const least = `at least ${gain(target.least)} points better`;
  const worthwhile = yours.caught + yours.missed;
  const loses = yours.share < -0.005;

  const rows = [
    {
      label: 'Changes it ships', value: some(yours.ships),
      how: `Out of 100 tests. About ${some(worthwhile)} of the 100 changes are worth shipping, but nobody can see which.`,
    },
    {
      label: 'Shipped, but not worth it', value: some(yours.losers),
      how: rule.cost ? `They do harm, or they don’t earn back the ${cost} it costs to keep them.` : 'They do harm, and the test said they helped.',
    },
    {
      label: 'Worth it, but turned down', value: `${some(yours.missed)} of ${some(worthwhile)}`,
      how: 'Nobody ever hears about these, which is why a strict rule feels safer than it is.',
    },
    {
      label: 'The best bar for these numbers', value: free ? 'Any gain' : `+${gain(target.least)}`,
      note: free ? null : 'Measured gain, in orders per 100 people',
      how: `When ${rule.wins} in 100 tests clearly win, only about ${share(target.trust)} of a measured gain is real. The rest is luck. `
        + (free ? 'With so little to earn back, any gain is worth taking.'
          : `What’s left has to earn back ${cost} in a year. In a testing tool, that bar is ${target.bar > 0.99 ? 'more than 99%' : `about ${share(target.bar)}`} confidence.`),
    },
  ];
  if (yours.overstated !== null) {
    const times = 1 + yours.overstated;
    rows.splice(3, 0, {
      label: 'How big its wins look, against what they are', value: `${times < 10 ? tenth(times) : count(times)} times`,
      how: `A change needs some luck to pass, so the ones that pass had more than their share. Take about ${share(1 - 1 / times)} off before you put a win in a plan.`,
    });
  }

  const same = { '0once': 'any', '95daily': 'first', '95once': 'wait' }[rule.bar + rule.look];
  const bars = [
    ['yours', 'Your rule'],
    ['best', 'The best rule for these numbers'],
    ['any', 'Ship anything that looks better'],
    ['first', 'Ship on the first day it hits 95%'],
    ['wait', 'Wait for 95%'],
    ...(rule.test ? [] : [['old', 'This project’s first rule']]),
  ].filter(([key]) => key !== same)
    .map(([key, label]) => ({ key, label, share: result[key].share, text: result[key].share < -0.005 ? 'Loses money' : share(result[key].share) }));

  return {
    name: ruleName(rule),
    says: loses ? [' loses money.'] : [' keeps ', share(yours.share), ' of the profit on offer.'],
    lede: top.share < 0.1 ? `Hardly any change here is worth ${cost}. The best rule is close to not shipping at all.`
      : top.share - yours.share < 0.03 ? `No rule does much better with tests like these. The best one keeps ${share(top.share)}.`
        : `The best rule here keeps ${share(top.share)}: ship ${free ? 'whatever measures better' : `when the new version measures ${least}`}. `
          + `Over ten tests, that’s about ${dollars(rough(10 * (top.value - yours.value)), false, place.currency)} a year more than yours.`,
    rows, bars,
  };
}

export function fadedWords({ bar, look }, { all, passed, back }) {
  const used = bar || 95;
  return {
    headline: `On real tests, ${share(back / passed)} of the results that passed ${used}% didn’t stay there.`,
    lede: `ASOS published 78 of its own tests, with the results recorded as they ran. ${passed} of ${all} results passed ${used}% confidence at some point. By the end, ${back} of those had dropped back.`,
    note: !bar ? 'Your rule has no bar to pass, so this uses 95%.'
      : look === 'daily' ? 'Your rule would have acted on all of them. That can still pay when mistakes are cheap, but don’t plan around gains that look like that.'
        : 'Your rule waits for the end, so it would have skipped those. Anyone who peeked wouldn’t have.',
  };
}
