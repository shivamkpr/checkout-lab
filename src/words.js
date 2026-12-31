// Everything the page says about a shop. It's all worked out from the numbers, so it's
// true for any shop, and tests can read it.
import { arrivals, choices, HORIZON, landedShare } from './engine.js';
import { flagship } from './stores.js';
import { chance, levels } from './link.js';
import { about, apart, cents, count, dollars, percent, plain, rough, size, tenth } from './format.js';

export const doing = { ship: 'shipping', hold: 'holding', change: 'changing it' };
export const short = { ship: 'Ship', hold: 'Hold', change: 'Change' };
// The same, for a case that names its own calls.
export const act = (store, choice) => (store?.doing || doing)[choice];
const capital = text => text[0].toUpperCase() + text.slice(1);
const weeks = n => ['one week', 'two weeks', 'three weeks', 'four weeks', 'five weeks', 'six weeks'][n - 1];
const did = { ship: 'shipped it', hold: 'held', change: 'changed it' };
// "1 more return", "2.3 fewer orders", "the same number of returns".
function change(value, text, noun) {
  if (!Number(text)) return `the same number of ${noun}s`;
  const one = Number(text) === 1;
  return `${one ? 1 : text} ${value > 0 ? 'more' : 'fewer'} ${noun}${one ? '' : 's'}`;
}
const share = odds => odds < 0.05 ? 'almost none' : odds > 0.95 ? 'almost all'
  : odds >= 0.45 && odds < 0.55 ? 'about half' : `about ${Math.round(odds * 10)} in 10`;

export function calls(store) {
  if (store.calls) return store.calls;
  const { days, cost } = store.retest;
  return {
    ship: { name: 'Ship it', detail: 'Everyone gets one-tap today.' },
    hold: {
      name: `Hold ${store.hold} days`,
      detail: 'Keep the old checkout until the returns are in. Ship it only if it pays.',
    },
    change: {
      name: 'Change it',
      detail: `Add a ten-minute undo and test again. It should keep about 80% of the win and bring returns close to normal. ${days} days, ${size(cost)}.`,
    },
  };
}

/* ---------- The evidence ---------- */

export function evidence(store, f) {
  const { orders, back, carts, money, usual } = store;
  const higher = Math.round(100 * (f.running - 1));
  const speed = higher ? `${Math.abs(higher)}% ${higher > 0 ? 'higher' : 'lower'}` : 'level';
  const landed = Math.max(1, Math.round(10 * f.landed));
  const [lift] = plain(100 * f.lift);
  return {
    headline: `One-tap won${store === flagship ? '' : ' again'}: ${change(f.lift, lift, 'order')} in every 100 carts.`,
    lede: `That’s about ${size(f.sales)} more in sales over the next ${HORIZON} days, before refunds.`,
    rows: [
      {
        label: 'Orders per 100 carts', old: tenth(100 * f.rate.old), tap: tenth(100 * f.rate.tap),
        how: `${count(orders.old)} of ${count(carts)} carts on the old checkout, and ${count(orders.tap)} of ${count(carts)} on one-tap. That’s ${tenth(100 * f.lift)} points more, with a 95% range of ${tenth(100 * f.low)} to ${tenth(100 * f.high)}.`,
      },
      {
        label: 'Sent back so far, per 100 orders', old: tenth(100 * f.soFar.old), tap: tenth(100 * f.soFar.tap),
        how: `${count(back.old)} old-checkout orders and ${count(back.tap)} one-tap orders, so one-tap is running ${speed}. Only about ${landed} in 10 returns have had time to arrive. This early, more returns and faster returns look the same.`,
      },
      {
        label: 'Sent back in the end, per 100 orders', old: count(100 * usual), tap: '?',
        note: store.weeks > 2 ? `Returns take about ${weeks(store.weeks)}. The test ran for two.`
          : 'Returns take about two weeks from the day of the order.',
        how: `${count(100 * usual)} in 100 is normal for this shop. ` + (store.weeks > 2
          ? 'The test ended before most one-tap returns could arrive, so nobody knows that figure yet.'
          : 'Orders from the last days of the test can still come back, so nobody knows the one-tap figure yet.'),
      },
    ],
    kept: {
      label: 'A kept order earns', value: cents(f.money.keep),
      how: `${cents(money.price)} minus ${cents(money.cost)} for the record, ${cents(f.money.fee)} in card fees and ${cents(money.postage)} postage.`,
    },
    returned: {
      label: 'A returned one costs', value: cents(f.money.lose),
      how: `${cents(f.money.fee)} in card fees, ${cents(money.postage)} postage, a ${cents(money.label)} return label, ${cents(money.handling)} handling and ${cents(money.lost)} lost on the record.`,
    },
    voices: [
      {
        name: 'Nina', role: 'growth',
        says: `That’s ${size(f.sales * 7 / HORIZON)} a week in extra sales. ` + (
          higher >= 10 ? 'People who buy by mistake send it back straight away, so that gap will shrink.'
            : higher <= -5 ? 'If anything, fewer people are sending records back.'
              : 'And returns look about the same as before.'),
      },
      {
        name: 'Omar', role: 'operations',
        says: higher >= 10
          ? `Returns are already running ${higher}% higher, and ${f.landed < 0.5 ? 'most of them haven’t come back yet' : 'there are more to come'}.`
          : `Returns look ${higher <= -5 ? 'low' : 'normal'} so far, but only about ${landed} in 10 of them are in.`,
      },
    ],
  };
}

/* ---------- The bet, before anyone knows how it went ---------- */

export function odds(store, worth, choice) {
  if (store.settle) return `It comes out on top in ${share(worth[choice].first)} of the futures that fit the evidence.`;
  const chance = worth[choice].odds;
  const futures = `${share(chance)} of the futures that fit this test`;
  if (choice === 'ship') return `${capital(futures)} end ahead of the old checkout.`;
  if (choice === 'change') return `The new version earns back its ${size(store.retest.cost)} in ${futures}.`;
  return `The wait turns up a winner in ${futures}.` +
    (chance < 0.9 ? ' In nearly all the rest, you’ve lost nothing.' : '');
}

// The call is judged before anyone knows how it went.
export function before(store, worth, choice) {
  return `${odds(store, worth, choice)} ` + (choice === worth.best ? 'That was the best of the three.'
    : `The best of the three was ${act(store, worth.best)}` + (rough(worth[worth.best].value)
      ? `, at about ${about(worth[worth.best].value, store.sign)}.` : ', because the others lose money.'));
}

export const opening = (store, worth, choice) => `On the day, ${act(store, choice)} was worth ` +
  (rough(worth[choice].value) ? `about ${about(worth[choice].value, store.sign)}.` : 'nothing either way.');

export const spread = (worth, sign) => `${about(worth.low, sign)} to ${about(worth.high, sign)}`;

/* ---------- What happened ---------- */

export function verdict(worth, actual, judged, choice, wrong) {
  const { best } = worth;
  if (judged.call === 'best') return actual[choice] < 0
    ? 'The best of the three, and it still lost.' : 'The best of the three.';
  if (wrong) return wrong[choice];
  if (judged.call === 'close') return 'Nearly the best of the three.';
  if (judged.call === 'losing') return actual[choice] > 0 ? 'You got away with it.'
    : judged.fortune === 'bad' ? 'A losing bet, then bad luck.' : 'A losing bet.';
  return {
    ship: { hold: 'A risk you didn’t need to take.', change: 'It was worth fixing first.' },
    hold: { ship: 'Too careful.', change: 'It was worth fixing, not waiting.' },
    change: { ship: 'A fix it didn’t need.', hold: 'You paid for a fix too soon.' },
  }[choice][best];
}

export function outcome(store, f, actual, choice) {
  if (store.settle) return store.outcome[choice];
  const { truth } = store;
  const limit = (f.money.keep - f.base / (f.rate.old + truth.lift)) / f.money.swing;
  if (choice === 'ship') {
    const [rate, most] = apart(truth.returns, limit);
    return actual.ship > 0
      ? `One-tap orders came back ${rate} of the time. The win could afford ${most}.`
      : `One-tap orders came back ${rate} of the time. Anything over ${most} loses money.`;
  }
  if (choice === 'hold') {
    const [seen, most] = apart(truth.seen, f.afford);
    const look = `By day ${store.hold} the returns pointed to ${seen}, ${actual.holdShips ? 'under' : 'over'} the ${most} the win could afford, so you ${actual.holdShips ? 'shipped it' : 'kept the old checkout'}. `;
    if (!actual.holdShips) return look + (actual.ship < 0
      ? `Shipping on day one would have lost ${size(actual.ship)}.`
      : `This time that was wrong: shipping would have earned ${size(actual.ship)}.`);
    return look + (actual.hold > 0
      ? `The wait cost you ${size(actual.ship - actual.hold)}.`
      : 'The real numbers came in worse, and it lost money.');
  }
  if (!actual.changeShips) {
    return `The second test said the new version wouldn’t pay, so you kept the old checkout. You’re out the ${size(store.retest.cost)}.`;
  }
  return `The undo kept ${percent(truth.changed.lift / truth.lift, 0)} of the win and brought returns to ${percent(truth.changed.returns)}. After paying for the second test, you finished ${size(actual.change)} ${actual.change > 0 ? 'ahead' : 'behind'}.`;
}

export function confidence(worth, choice, sure, store) {
  return `You were ${levels[sure].toLowerCase()}. ` + (choice === worth.best
    ? 'On the day, it was the best bet.'
    : `On the day, ${act(store, worth.best)} was the better bet.`);
}

export function colleague(worth, theirs, choice, store) {
  const bet = worth[theirs.choice].value;
  const sure = levels[theirs.sure].toLowerCase();
  return theirs.choice === choice ? `Your colleague made the same call, and was ${sure}.`
    : `Your colleague ${store?.settle ? `chose “${store.calls[theirs.choice].name}”` : did[theirs.choice]}, and was ${sure}. ` +
      `On the day, that was worth ${rough(bet) ? `about ${about(bet, store?.sign)}` : 'nothing either way'}.`;
}

// After a few shops: are you beating a habit, and are you as good as you think?
export function tally(log) {
  const right = log.filter(call => call.choice === call.best).length;
  const [habit, hits] = choices.map(choice => [choice, log.filter(call => call.best === choice).length])
    .sort((a, b) => b[1] - a[1])[0];
  const said = log.reduce((sum, call) => sum + chance[call.sure], 0) / log.length;
  return `${log.length} calls so far, ${right === log.length ? 'all' : right || 'none'} the best of the three. ` +
    `Always ${doing[habit]} would have got ${hits}.` + (log.length < 3 ? ''
    : ` You expected to be right ${percent(said, 0)} of the time, and you were right ${percent(right / log.length, 0)}.`);
}

/* ---------- What to take away ---------- */

// Extra returns per 100 carts, against the old checkout.
const extra = (store, f, lift, returns) =>
  100 * ((f.rate.old + lift) * returns - f.rate.old * store.usual);

export function lesson(store, f) {
  const { lift, returns } = store.truth;
  const more = extra(store, f, lift, returns);
  const afford = 100 * lift * f.money.keep / f.money.swing;
  const [orders, back, most] = plain(Math.abs(100 * lift), Math.abs(more), afford);
  const facts = `${capital(change(lift, orders, 'order'))}. ${capital(change(more, back, 'return'))}.`;
  return {
    headline: lift <= 0 ? `The win wasn’t real. ${facts}`
      : more <= 0 || !Number(back) ? facts
        : back === most ? `${facts} That’s about all the win could afford.`
          : `${facts} The win could ${more > afford ? 'only ' : ''}afford ${most}.`,
    note: Math.abs(lift - f.lift) >= 0.003
      ? `The test measured ${tenth(100 * f.lift)} more orders. A test is a sample, so the real figure is never quite the same.` : '',
  };
}

export function sum(store, worth, f) {
  const afford = 100 * f.lift * f.money.keep / f.money.swing;
  const pace = extra(store, f, f.lift, f.pace);
  const expected = extra(store, f, f.lift, worth.returns);
  const higher = Math.round(100 * (f.running - 1));
  const wait = `Waiting ${store.hold} days`;
  return [
    `The win is ${tenth(100 * f.lift)} more orders per 100 carts. At ${cents(f.money.keep)} each, that’s ${cents(100 * f.lift * f.money.keep)}.`,
    `Every extra return wipes out ${cents(f.money.swing)}: the ${cents(f.money.keep)} you’d have earned plus the ${cents(f.money.lose)} it costs. So the win can afford ${tenth(afford)}.`,
    higher < 5 ? `Returns were running ${higher < -1 ? `${-higher}% low` : 'at the usual rate'}, so there was no sign of extra ones.`
      : `Returns were running ${higher}% high. ` + (expected > 0.05
        ? `Some of that may be people sending records back sooner, so expect about ${tenth(expected)} extra per 100 carts, not ${tenth(pace)}.`
        : 'People sending records back sooner would be enough to explain it, so expect no extra ones.'),
    {
      ship: `That leaves plenty of room. ${wait} would have given up about ${size(worth.ship.value - worth.hold.value)}.`,
      hold: (worth.ship.value < 0 ? 'That’s too many to ship on average, but it’s early and it could go either way. '
        : 'That’s close to the limit, and it’s early. ') +
        `${wait} costs little and answers the question.`,
      change: (worth.ship.value < 0 ? 'That’s too many to ship as it is. ' : 'That’s close to the limit. ') +
        `The win is big enough to pay for a fix, so fix it.`,
    }[worth.best],
  ];
}

// Three shares of 100, as whole ones that still add up.
export function whole(parts) {
  const filled = parts.map(Math.floor);
  const order = [0, 1, 2].sort((a, b) => (parts[b] - filled[b]) - (parts[a] - filled[a]));
  for (let i = 0; filled[0] + filled[1] + filled[2] < 100; i++) filled[order[i]]++;
  return filled;
}
export const crate = (rate, returns) => whole([100 * rate * (1 - returns), 100 * rate * returns, 100 * (1 - rate)]);

/* ---------- The next 90 days, as they play ---------- */

export function captions(store, actual) {
  const { ship } = actual.paths;
  const end = ship.length - 1;
  const peak = ship.indexOf(Math.max(...ship));
  const zero = ship.findIndex((value, day) => day > peak && value <= 0);
  const list = [];
  if (peak > 1 && peak < 45 && ship[end] < 0) {
    const landed = landedShare(arrivals(7 * store.weeks, store.truth.sooner), 0, peak);
    list.push([peak, `Shipping is ${size(ship[peak])} ahead. ${landed < 0.2 ? 'Hardly any returns are in yet.' : 'More returns are still to come.'}`]);
    if (zero > peak + 3) list.push([zero, 'The returns catch up. Shipping is back to zero.']);
  } else {
    const day = store.hold > 10 ? 7 : 14;
    list.push([day, `Shipping is ${size(ship[day])} ${ship[day] < 0 ? 'behind' : 'ahead'} after ${day / 7 === 1 ? 'a week' : 'two weeks'}.`]);
  }
  if (store.hold === store.retest.days) {
    list.push([store.hold, (actual.holdShips ? 'The returns look low enough, so Hold ships it.'
      : 'The returns are too high for Hold to ship it.') + ` The second test ${actual.changeShips ? 'passes' : 'fails'}.`]);
  } else {
    list.push(
      [store.hold, actual.holdShips ? 'The returns look low enough, so Hold ships it.' : 'The returns are too high, so Hold keeps the old checkout.'],
      [store.retest.days, actual.changeShips ? 'The second test passes, so the new version goes live.' : 'The second test fails, so Change goes back to the old checkout.'],
    );
  }
  list.push(
    [HORIZON, 'The last orders that count. Their returns are still to come.'],
    [end, `The last return is in. Shipping finishes ${size(ship[end])} ${ship[end] < 0 ? 'behind' : 'ahead'}.`],
  );
  // Two on the same day would talk over each other.
  return list.sort((a, b) => a[0] - b[0]).filter(([day], i, all) => i === all.length - 1 || day !== all[i + 1][0]);
}

/* ---------- Bet plus luck is what happened ---------- */

// Worked out from the rounded figures, so the line on the page adds up.
export function equation(worth, actual, choice, sign) {
  const bet = rough(worth[choice].value);
  const result = rough(actual[choice]);
  return { bet: dollars(bet, true, sign), luck: dollars(result - bet, true, sign), result: dollars(result, true, sign) };
}
