// The cases. "One-tap won its test" and "Can this one wait?" run on the record-shop model.
// The others bring their own: `possible` turns seven numbers into one future the evidence allows,
// `settle` says what each call earns in it, and `truth` is the future that came true, picked by hand.
import { margins, normal } from './engine.js';
import { comparison, tests } from './experiment.js';
import { cents, count, percent, size, tenth } from './format.js';
import { flagship, makeStore } from './stores.js';

const shop = 'Side B Records';
const nina = { name: 'Nina', role: 'growth' };
const omar = { name: 'Omar', role: 'operations' };

// What an order earns once the usual share has come back.
const { keep, swing } = margins(flagship.money);
const each = keep - flagship.usual * swing;

/* ---------- 14 wins that don't add up ---------- */

const wins = [1.9, 1.6, 1.4, 1.3, 1.2, 1.1, 1, 0.9, 0.8, 0.7, 0.7, 0.7, 0.7, 0.6]; // % more orders, as measured
const real = [1.3, 1.2, 0.9, 1, 0.8, 0.9, 0.6, 0.7, 0.5, 0.4, 0.6, 0.5, 0.3, 0.4]; // and what each was really worth
const add = list => Math.round(10 * list.reduce((sum, value) => sum + value, 0)) / 10;
const paper = add(wins);
const came = add(real);
const cut = 9;
const earns = 40000; // next year's profit from 1% more orders
const stuck = 30000; // the cost of stock for 1% that never comes
const stock = (ordered, sold) => earns * Math.min(ordered, sold) - stuck * Math.max(0, ordered - sold);

const winners = {
  id: 'winners', sign: '$', record: 'Quiet Engines', shop, subject: 'A year of tests',
  title: '14 wins that don’t add up',
  line: 'The board wants one number for the whole year.',
  headline: `This year’s 14 wins add up to +${paper}%.`,
  lede: 'The board wants one number, and next year’s stock gets ordered from it. What do you tell them?',
  figure: { wins, line: 0.6 },
  sheets: [
    {
      names: ['First test', 'Tested again'],
      rows: [{
        label: 'One of the winners', old: `+${wins[2]}%`, tap: '+0.8%',
        how: 'Delivery dates in the cart. Nothing changed between the two tests except who happened to visit.',
      }],
    },
    {
      rows: [
        {
          label: 'Tests that won', value: `${wins.length} of 100`,
          how: `A test had to show at least +${wins.at(-1)}% to count as a win. Most changes this shop tries do less than that.`,
        },
        {
          label: 'Orders, against last year', value: '+11%', note: 'Marketing spent 8% more this year.',
          how: 'So at least some of that growth came from somewhere else.',
        },
        { label: '1% more orders earns', value: size(earns), how: 'Profit over next year, if the records are in stock when people want them.' },
        { label: 'Stock for 1% that never comes costs', value: size(stuck), how: 'Storage, then selling it off cheap.' },
      ],
    },
  ],
  voices: [
    { ...nina, says: 'Every one of these passed 95%. We can’t report less than we measured.' },
    { ...omar, says: 'I order the stock from whatever number you give the board.' },
  ],
  calls: {
    ship: { name: `Report +${paper}%`, detail: 'Add up the 14 wins as they were measured.' },
    hold: { name: 'Hold a quarter', detail: 'Keep 1 visitor in 10 on last January’s shop, measure all the changes at once, then report that.' },
    change: { name: `Report about +${cut}%`, detail: 'Take 40% off for luck, as the retest did, and report that today.' },
  },
  doing: { ship: `reporting +${paper}%`, hold: 'holding a quarter', change: `reporting about +${cut}%` },
  measure: 'Next year’s profit, against ordering the same stock as this year.',
  possible(u) {
    const sold = paper * (0.5 + 0.28 * u[0]) + 1.1 * normal(u[1]);
    return { sold, seen: sold + 0.9 * normal(u[2]) };
  },
  settle: ({ sold, seen }) => ({
    ship: stock(paper, sold),
    hold: 0.75 * stock(seen, sold) - 0.25 * 0.1 * sold * earns,
    change: stock(cut, sold),
  }),
  truth: { sold: came, seen: 9.8 },
  wrong: { ship: 'You promised the luck too.', hold: 'You could have said it sooner.' },
  outcome: {
    ship: `The changes were really worth +${came}%. You ordered stock for +${paper}%, and what never sold cost ${size(stuck * (paper - came))}.`,
    hold: `The quarter showed +9.8%, and the changes were really worth +${came}%. It was a good number, but the stock went in three months late.`,
    change: `The changes were really worth +${came}%. You ran a little short, and nothing was left on the shelf.`,
  },
  lesson: {
    headline: `The 14 wins were worth +${came}%, not +${paper}%.`,
    note: 'Outside a made-up case you never get to see this split. You only know the luck is in there.',
    figure: { wins, real, line: 0.6 },
    sum: worth => [
      'Only results above the line get counted, and a lucky result clears it more easily than an unlucky one. So a list of winners comes with luck in it.',
      `The winner tested again came back at +0.8%, down from +${wins[2]}%. That’s about 40% less.`,
      `Take 40% off +${paper}% and you get about +${cut}%. It’s rough, and it’s much closer than the total.`,
      `Waiting a quarter gets you a better number and late stock. That trade costs about ${size(worth.change.value - worth.hold.value)}.`,
    ],
  },
  known: [
    `14 of 100 tests won. As measured, they add up to +${paper}%.`,
    `One winner was tested again. It fell from +${wins[2]}% to +0.8%.`,
    `1% more orders earns ${size(earns)}. Stock for 1% that never comes costs ${size(stuck)}.`,
  ],
  flip: {
    ship: 'If more winners shrink when they’re tested again, cut the number before the stock is ordered.',
    hold: 'If the held-back visitors settle on a number early, report it early.',
    change: `If more winners are tested again and keep their size, report closer to +${paper}%.`,
  },
  method: [
    'What’s open is how much of the total is luck. The model lets the real figure be anywhere from about half to about four fifths of what was measured, plus some noise.',
    'The biggest assumption is that range. It comes from a simulated year of small changes, where a result has to clear 95% to be counted.',
  ],
  source: { before: 'This is called the winner’s curse. ', text: 'Netflix wrote up how it corrects for it', href: 'https://simonejdemyr.com/docs/estimating-returns-2024.pdf' },
};

/* ---------- Where did the orders go? ---------- */

const [first, second] = tests.map(({ rows }) => ({ all: comparison(rows), phone: comparison(rows, 'Mobile'), desk: comparison(rows, 'Desktop') }));
const seenPay = arm => 100 * arm.orders / arm.visible;
const lost = first.all.control.orders - first.all.variant.orders;
const perDay = 2 * first.all.control.eligible / 14;
const phones = first.phone.control.eligible / first.all.control.eligible;
const gap = metric => tenth(metric.delta);

const orders = {
  id: 'orders', sign: '$', record: 'Velvet Static', shop, subject: 'Velvet Static, 12-inch LP, $28',
  title: `Where did ${count(lost)} orders go?`,
  line: 'The first one-tap test lost. Find the step, then decide.',
  headline: `The new checkout lost ${count(lost)} orders.`,
  lede: `This was the shop’s first try at one-tap. Each version got ${count(first.all.control.eligible)} carts. Find the step where the orders went, then decide.`,
  figure: { test: 0 },
  sheets: [{
    names: ['Old checkout', 'One-tap'],
    rows: [
      {
        label: 'Orders per 100 carts', old: tenth(first.all.conversion.a), tap: tenth(first.all.conversion.b),
        how: `${count(first.all.control.orders)} orders on the old checkout and ${count(first.all.variant.orders)} on one-tap, from ${count(first.all.control.eligible)} carts each.`,
      },
      {
        label: 'Payments the bank approved', old: percent(first.all.approval.a / 100), tap: percent(first.all.approval.b / 100),
        how: 'So the orders were lost before anyone’s card was charged.',
      },
      { label: 'An order earns', value: cents(each), how: 'After card fees, postage and the usual share of returns.' },
    ],
  }],
  voices: [
    { ...nina, says: 'It lost. Let’s stop it and spend the time on something else.' },
    { ...omar, says: 'Three people rang today to ask how to pay us.' },
  ],
  calls: {
    ship: { name: 'Ship it on desktop', detail: 'Phones keep the old checkout, and the team moves on.' },
    hold: { name: 'Drop it', detail: 'Everyone keeps the old checkout.' },
    change: { name: 'Fix it and test again', detail: 'Repair the step that lost the orders, then test on everyone. 21 days, $5,000.' },
  },
  doing: { ship: 'shipping it on desktop', hold: 'dropping it', change: 'fixing it' },
  measure: 'Profit over 90 days, against keeping the old checkout.',
  possible(u) {
    return {
      desk: first.desk.conversion.delta / 100 + 0.00546 * normal(u[0]),
      phone: u[3] < 0.12 ? -0.03 : 0.037 * (0.4 + 0.8 * u[1]) + 0.005 * normal(u[2]),
      noise: 0.0036 * normal(u[4]),
    };
  },
  settle({ desk, phone, noise }) {
    const daily = perDay * each * ((1 - phones) * desk + phones * phone);
    const passes = daily + noise * perDay * each > 0;
    return { ship: 90 * perDay * each * (1 - phones) * desk, hold: 0, change: (passes ? 69 * daily : 0) - 5000 };
  },
  truth: { desk: second.desk.conversion.delta / 100, phone: second.phone.conversion.delta / 100, noise: 0 },
  wrong: { ship: 'You left the phones behind.', hold: 'You dropped a winner.' },
  outcome: {
    ship: `Desktop kept its ${gap(second.desk.conversion)} extra orders per 100 carts. Phones, with ${percent(phones, 0)} of the carts, never got them.`,
    hold: 'Nothing changed. The design worked, and a missing button hid it.',
    change: `With the button back, phones gained ${gap(second.phone.conversion)} orders per 100 carts and desktop gained ${gap(second.desk.conversion)}.`,
  },
  lesson: {
    headline: 'The Pay button went missing on phones. The design was fine.',
    figure: {
      crates: ['Old checkout', 'One-tap'].map((title, i) => {
        const arm = [first.phone.control, first.phone.variant][i];
        return { title, parts: [arm.orders, arm.eligible - arm.visible, arm.visible - arm.orders].map(n => 100 * n / arm.eligible) };
      }),
      words: ['ordered', 'never saw a Pay button', 'saw it and left'],
      note: 'Out of every 100 carts on phones.',
    },
    sum: () => [
      `Both versions got the same carts, so go down the steps and stop at the first that differs. On phones, Pay appeared in ${percent(first.phone.visibility.b / 100, 0)} of one-tap carts, against ${percent(first.phone.visibility.a / 100)}.`,
      `Of the people who did see it, ${tenth(seenPay(first.phone.variant))}% ordered, against ${tenth(seenPay(first.phone.control))}%. So the design works when it’s there.`,
      `Desktop, where nothing broke, went from ${tenth(first.desk.conversion.a)} orders per 100 carts to ${tenth(first.desk.conversion.b)}.`,
      `Phones have ${percent(phones, 0)} of the carts. Desktop alone leaves most of the gain behind, and three weeks and $5,000 is a small price for it.`,
    ],
  },
  known: [
    `One-tap took ${tenth(first.all.conversion.b)} orders per 100 carts, against ${tenth(first.all.conversion.a)}.`,
    `On phones, Pay appeared in ${percent(first.phone.visibility.b / 100, 0)} of one-tap carts, against ${percent(first.phone.visibility.a / 100)}. On desktop it was the same for both.`,
    `Of phone shoppers who saw Pay, ${tenth(seenPay(first.phone.variant))}% ordered with one-tap, against ${tenth(seenPay(first.phone.control))}%.`,
  ],
  flip: {
    ship: 'If the button turns out to be a quick fix, put phones back in.',
    hold: 'If people who saw the button ordered more than before, fix it and test again.',
    change: 'If phones still lose once the button is back, keep one-tap on desktop only.',
  },
  method: [
    `What’s open is the size of the win on desktop, and whether phones would win too once the button is back. The model gives 12 chances in 100 that something else was wrong on phones.`,
    'The biggest assumption is that one-tap orders come back at the usual rate. “One-tap won its test” asks whether they do.',
  ],
  csv: true,
};

/* ---------- Cash at the door ---------- */

const people = 600000; // visitors in 90 days
const online = 330; // what a delivered order earns, in rupees
const cash = 290;
const refusal = 240; // and what a refused one costs
const cod = { visitors: 30000, before: 900, after: 1290, cash: 660, arrived: 410, refused: 98 };
const thousand = n => 1000 * n / cod.visitors;
const [was, now, inCash] = [cod.before, cod.after, cod.cash].map(thousand);
const paidOnline = now - inCash;
const moved = was - paidOnline;
const perOnline = 0.98 * online - 0.02 * refusal;
const perCash = refused => cash - (cash + refusal) * refused;
const limit = (cash - moved * perOnline / inCash) / (cash + refusal);
const soFar = cod.refused / cod.arrived;
const third = 0.33;
const rupees = value => '₹' + count(value);

const door = {
  id: 'cod', sign: '₹', record: 'Night Bus', shop: shop + ', India', subject: 'Night Bus, 12-inch LP, ₹1,499',
  title: 'Cash at the door',
  line: 'Orders are up 43%. One parcel in four is refused.',
  headline: `Cash on delivery won: ${percent(now / was - 1, 0)} more orders.`,
  lede: `The India shop let half its visitors pay in cash when the parcel arrives. Orders went from ${was} to ${now} for every 1,000 visitors.`,
  figure: {
    crates: [{ title: '100 cash parcels so far', parts: [cod.arrived - cod.refused, cod.refused, cod.cash - cod.arrived].map(n => 100 * n / cod.cash) }],
    words: ['accepted', 'refused at the door', 'still on the road'],
  },
  sheets: [
    {
      names: ['Online only', 'With cash'],
      rows: [
        {
          label: 'Orders per 1,000 visitors', old: tenth(was), tap: tenth(now),
          how: `${count(cod.before)} orders from ${count(cod.visitors)} visitors without the offer, and ${count(cod.after)} from ${count(cod.visitors)} with it.`,
        },
        {
          label: 'Paid online, per 1,000 visitors', old: tenth(was), tap: tenth(paidOnline),
          how: `Some people who would have paid online chose cash instead. The other ${inCash} orders in every 1,000 visitors were cash.`,
        },
      ],
    },
    {
      names: ['Paid online', 'Paid in cash'],
      rows: [
        {
          label: 'Refused at the door so far', old: '2%', tap: percent(soFar, 0), note: `${cod.cash - cod.arrived} of ${cod.cash} cash parcels haven’t been accepted or refused yet.`,
          how: `${cod.refused} of the ${cod.arrived} cash parcels with an answer. Most of the others have already been tried once, and nobody was in or nobody had the cash.`,
        },
        { label: 'A delivered order earns', old: rupees(online), tap: rupees(cash), how: 'The courier charges ₹40 to collect the cash.' },
        { label: 'A refused one costs', old: rupees(refusal), tap: rupees(refusal), how: 'Postage there, postage back, and repacking.' },
      ],
    },
  ],
  voices: [
    { name: 'Kavya', role: 'growth, India', says: 'People want to see the parcel before they pay. This is how we grow here.' },
    { name: 'Rohan', role: 'operations, India', says: 'One in four cash parcels comes straight back, and I pay the courier both ways.' },
  ],
  calls: {
    ship: { name: 'Offer it to everyone', detail: 'Any visitor can pay cash at the door from today.' },
    hold: { name: 'Keep it off', detail: 'Online payment only, as before.' },
    change: { name: 'Ask for ₹99 up front', detail: 'They pay ₹99 online and the rest at the door. Hardly anyone refuses, but most of the new buyers drop out.' },
  },
  doing: { ship: 'offering it to everyone', hold: 'keeping it off', change: 'asking for ₹99 up front' },
  measure: 'Profit over 90 days, against taking online payment only.',
  possible(u) {
    const near = soFar + 0.021 * normal(u[0]);
    return {
      extra: (now - was) / 1000 + 0.00155 * normal(u[1]),
      // Parcels still out are refused up to 60% more often than the ones already answered.
      refused: near * (cod.arrived + (cod.cash - cod.arrived) * (1 + 0.6 * u[2])) / cod.cash,
      stay: 0.05 + 0.2 * u[3], after: 0.05 + 0.07 * u[4], half: 0.3 + 0.4 * u[5],
    };
  },
  settle({ extra, refused, stay, after, half }) {
    const base = was / 1000 * perOnline;
    return {
      ship: people * (paidOnline / 1000 * perOnline + (moved / 1000 + extra) * perCash(refused) - base),
      hold: 0,
      change: people * (extra * stay * perCash(after) - moved / 1000 * half * (perOnline - perCash(after))),
    };
  },
  truth: { extra: (now - was) / 1000, refused: third, stay: 0.14, after: 0.08, half: 0.5 },
  wrong: { hold: 'Too careful, and it paid off.', change: 'The safe version gave up most of the gain.' },
  outcome: {
    ship: `${percent(third, 0)} of cash parcels were refused in the end. Anything over about ${percent(limit, 0)} loses money.`,
    hold: `${percent(third, 0)} of cash parcels would have been refused in the end. Anything over about ${percent(limit, 0)} loses money.`,
    change: 'Refusals fell to 8%, but only 14% of the new buyers were willing to pay ₹99 first.',
  },
  lesson: {
    headline: `${now - was} more orders, and ${tenth(inCash * third)} refused at the door. The win could afford ${tenth(inCash * limit)}.`,
    note: `At ${percent(soFar, 0)} so far, offering it was the better bet. At ${percent(third, 0)} it lost. That can happen to a good call, which is why this one should ship with a limit.`,
    figure: {
      crates: [
        { title: 'On the day', parts: [cod.arrived - cod.refused, cod.refused, cod.cash - cod.arrived].map(n => 100 * n / cod.cash) },
        { title: 'In the end', parts: [100 * (1 - third), 100 * third, 0] },
      ],
      words: ['accepted', 'refused', 'on the road'],
      note: 'Out of every 100 cash parcels.',
    },
    sum: worth => [
      `Of every ${inCash} cash orders, ${now - was} are new. The other ${moved} would have paid online.`,
      `A refusal wipes out ${rupees(cash + refusal)}: the ${rupees(cash)} you’d have earned plus the ${rupees(refusal)} it costs. So the offer breaks even at about ${percent(limit, 0)} refused.`,
      `So far it’s ${percent(soFar, 0)}. The parcels still out have already missed once, so expect it to rise to about ${percent(worth.averages.refused, 0)}.`,
      `That’s under the limit, so offer it, and switch it off if refusals settle above ${percent(limit, 0)}.`,
    ],
  },
  known: [
    `Orders went from ${was} to ${now} per 1,000 visitors. ${moved} of the ${inCash} cash orders would have been paid online anyway.`,
    `${percent(soFar, 0)} of cash parcels with an answer were refused. ${cod.cash - cod.arrived} of ${cod.cash} had no answer yet.`,
    `A delivered cash order earns ${rupees(cash)}. A refused one costs ${rupees(refusal)}.`,
  ],
  flip: {
    ship: `If refusals settle above ${percent(limit, 0)}, switch it off or ask for money up front.`,
    hold: `If refusals settle below ${percent(limit, 0)}, offer it.`,
    change: `If refusals settle below ${percent(limit, 0)} without it, drop the ₹99.`,
  },
  method: [
    'What’s open is how many of the parcels still on the road will be refused. The model lets them be refused up to 60% more often than the ones already answered.',
    'The biggest assumption is that the 9 orders that moved to cash would all have been paid online.',
  ],
  source: { before: 'The rates here are invented, but the problem is real. ', text: 'Meesho’s 2025 prospectus says 75.85% of its cash orders were delivered, against 96.39% of prepaid ones', href: 'https://nsearchives.nseindia.com/corporate/ADV_INE0VDM01015_09DEC2025.pdf' },
};

/* ---------- The AI analyst is sure ---------- */

const arms = [{ carts: 30000, tried: 25500, orders: 22950 }, { carts: 30000, tried: 23700, orders: 22278 }];
const [approved, approvedNow] = arms.map(arm => arm.orders / arm.tried);
const [took, tookNow] = arms.map(arm => arm.orders / arm.carts);
const carts = 2 * arms[0].carts / 14; // a day
const claim = 1000 * Math.round((approvedNow - approved) * carts * 365 * each / 1000);
const drop = 0.025;

const analyst = {
  id: 'analyst', sign: '$', record: 'Slow Signal', shop, subject: 'A card check before paying',
  title: 'The AI analyst is sure',
  line: 'It says ship. The meeting’s at four.',
  headline: 'The AI analyst says to ship it.',
  lede: 'The new checkout checks the card before it tries the payment. Here’s the summary for a four o’clock meeting, with the raw counts below it.',
  figure: {
    summary: {
      verdict: 'Ship the card check.',
      text: `${percent(approvedNow)} of payments went through, up from ${percent(approved)}. The result is significant (p < 0.001). At ${count(2 * arms[0].carts)} carts every two weeks, that’s about ${size(claim)} a year in recovered orders.`,
    },
  },
  sheets: [{
    names: ['Old checkout', 'New checkout'],
    rows: [
      { label: 'Carts', old: count(arms[0].carts), tap: count(arms[1].carts), how: 'Every cart was put in one group or the other as it reached the checkout.' },
      { label: 'Payments tried', old: count(arms[0].tried), tap: count(arms[1].tried), how: 'The new checkout checks the card first. If the check fails it asks for another card, and no payment is tried.' },
      { label: 'Payments that went through', old: count(arms[0].orders), tap: count(arms[1].orders), how: 'Each one is an order.' },
      { label: 'An order earns', value: cents(each), how: 'After card fees, postage and the usual share of returns.' },
    ],
  }],
  voices: [
    { ...nina, says: 'It’s never been wrong before, and the board meets at four.' },
    { ...omar, says: 'It’s been a slow two weeks down here.' },
  ],
  calls: {
    ship: { name: 'Ship it', detail: 'Everyone gets the card check today.' },
    hold: { name: 'Keep the old checkout', detail: 'Drop the card check, and tell the meeting why.' },
    change: { name: 'Make it optional', detail: 'Let people skip the check, and test again. 28 days, $14,000.' },
  },
  doing: { ship: 'shipping it', hold: 'keeping the old checkout', change: 'making it optional' },
  measure: 'Profit over 90 days, against keeping the old checkout.',
  possible: u => ({
    lift: tookNow - took + 0.0036 * normal(u[0]),
    fixed: 0.0204 * u[1] - 0.006 * u[2],
    noise: 0.0036 * normal(u[3]),
  }),
  settle: ({ lift, fixed, noise }) => ({
    ship: 90 * carts * lift * each,
    hold: 0,
    change: (fixed + noise > 0 ? 62 * carts * fixed * each : 0) - 14000,
  }),
  truth: { lift: -drop, fixed: 0.003, noise: -0.004 },
  wrong: { ship: 'The summary was wrong.', change: 'You paid for a second look you didn’t need.' },
  outcome: {
    ship: `Fewer payments failed because fewer were tried. Over 90 days the shop took about ${count(100 * Math.round(90 * carts * drop / 100))} fewer orders.`,
    hold: `You kept the old checkout. Shipping would have lost ${size(90 * carts * drop * each)}.`,
    change: 'The second test found no gain, so you kept the old checkout. You’re out the $14,000.',
  },
  lesson: {
    headline: 'More payments went through because fewer were tried.',
    note: 'Nothing in the summary was made up. It answered a different question from the one you had.',
    figure: {
      crates: arms.map((arm, i) => ({
        title: ['Old checkout', 'New checkout'][i],
        parts: [arm.orders, arm.tried - arm.orders, arm.carts - arm.tried].map(n => 100 * n / arm.carts),
      })),
      words: ['ordered', 'payment failed', 'never tried to pay'],
      note: 'Out of every 100 carts.',
    },
    sum: () => [
      `Both versions started with ${count(arms[0].carts)} carts, so count orders per 100 carts. That’s ${tenth(100 * took)} on the old checkout and ${tenth(100 * tookNow)} on the new one.`,
      'The summary divided by payments tried instead. People whose card failed the check gave up before they could count as a failed payment.',
      `The ${size(claim)} has the same problem. It adds ${Math.round(100 * (approvedNow - approved))} orders to every 100 carts, and there weren’t any extra orders.`,
      'So keep the old checkout. A result can be significant and still be about the wrong thing, so ask what it’s divided by.',
    ],
  },
  known: [
    `The summary said ${percent(approvedNow)} of payments went through, up from ${percent(approved)}.`,
    `Orders per 100 carts fell from ${tenth(100 * took)} to ${tenth(100 * tookNow)}.`,
    `${count(arms[0].tried - arms[1].tried)} fewer payments were tried, from the same number of carts.`,
  ],
  flip: {
    ship: 'If orders per 100 carts stay down, turn the card check off.',
    hold: 'If a new version lifts orders per 100 carts, and not only the approval rate, look at it again.',
    change: 'If the optional check doesn’t lift orders per 100 carts, drop it.',
  },
  method: [
    'What’s open is how far orders really fell, and whether an optional check would do better. The model lets it end anywhere from slightly worse than the old checkout to about 2 orders per 100 carts better.',
    'The biggest assumption is that people who gave up at the card check didn’t come back later to buy.',
  ],
};

/* ---------- All of them, in order ---------- */

const built = { orders, winners, cod: door, analyst };

export const list = [
  { id: flagship.id, record: flagship.record, title: 'One-tap won its test', line: 'Orders are up. Most returns aren’t in yet.' },
  orders,
  { id: 'wait', record: 'Small Weather', title: 'Can this one wait?', line: 'Another shop, another win, and its returns are slow.' },
  winners, door, analyst,
].map(({ id, record, title, line }) => ({ id, record, title, line }));

export const openStore = id => built[id] || (id === flagship.id ? flagship
  : id === 'wait' ? { ...makeStore('f0n3b'), id } : makeStore(id));

export const nextCase = (id, played) => {
  const at = list.findIndex(item => item.id === id);
  return [...list.slice(at + 1), ...list.slice(0, at + 1)].find(item => item.id !== id && !played.includes(item.id));
};
