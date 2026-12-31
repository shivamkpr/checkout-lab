import React, { useDeferredValue, useMemo, useState } from 'react';
import { choices, facts, weigh } from './engine.js';
import { about, count, percent } from './format.js';
import { calls } from './words.js';
import { study } from './study.js';
import { slug, source } from './brand.js';
import { csv } from './experiment.js';
import { saveFile } from './save.js';

const money = value => '$' + (Number.isInteger(value) ? count(value) : value.toFixed(2));

function knobs(store) {
  const { price, cost, label, handling, lost } = store.money;
  const step = price < 20 ? 0.5 : 1;
  const back = label + handling + lost;
  const near = (value, times) => Math.round(value * times / step) * step;
  return [
    { key: 'price', name: 'Price', start: price, min: near(price, 0.75), max: near(price, 1.5), step, show: money },
    { key: 'cost', name: 'What the record costs the shop', start: cost, min: near(cost, 0.5), max: near(cost, 1.25), step: 0.5, show: money },
    { key: 'back', name: 'Handling a return, on top of postage and fees', start: back, min: 0, max: near(back, 2), step: 0.5, show: money },
    { key: 'weeks', name: 'How long returns take', start: store.weeks, min: 2, max: 6, step: 1, show: value => `${value} weeks` },
    { key: 'sooner', name: 'One-tap returns could arrive faster by up to', start: store.sooner, min: 0, max: 1, step: 0.1, show: value => percent(value, 0) },
    { key: 'retest', name: 'Cost of the second test', start: store.retest.cost, min: 0, max: 20000, step: 1000, show: money },
  ];
}

function adjusted(store, { price, cost, back, weeks, sooner, retest }) {
  return {
    ...store, weeks, sooner,
    money: { ...store.money, price, cost, label: back, handling: 0, lost: 0 },
    hold: 7 * (weeks - 1),
    retest: { ...store.retest, cost: retest },
  };
}

export function Question({ store }) {
  const list = useMemo(() => knobs(store), [store]);
  const start = useMemo(() => Object.fromEntries(list.map(knob => [knob.key, knob.start])), [list]);
  const [values, setValues] = useState(start);
  const settled = useDeferredValue(values);
  const same = list.every(({ key }) => settled[key] === start[key]);
  const { shop, worth, f } = useMemo(() => {
    if (same) return { shop: store, worth: study(store).worth, f: study(store).f };
    const shop = adjusted(store, settled);
    return { shop, worth: weigh(shop), f: facts(shop) };
  }, [store, settled]);
  const names = calls(shop);
  return (
    <details className="question">
      <summary>Question the model</summary>
      <p>Don’t like an assumption? Change it. This redoes what each call was worth on the day, not what happened.</p>
      <div className="bench">
        <div className="knobs">
          {list.map(({ key, name, min, max, step, show }) =>
            <label key={key}><span>{name}</span><output>{show(values[key])}</output>
              <input type="range" min={min} max={max} step={step} value={values[key]} aria-valuetext={show(values[key])}
                onChange={event => setValues({ ...values, [key]: Number(event.target.value) })} />
            </label>)}
        </div>
        <div className="answer" aria-live="polite">
          <ul>{choices.map(key =>
            <li key={key} className={key === worth.best ? 'best' : undefined}>
              <span>{names[key].name}{key === worth.best && <small>Best bet</small>}</span><b>{about(worth[key].value)}</b></li>)}
          </ul>
          <p>{f.afford > 0
            ? `The win can afford one-tap returns of ${percent(f.afford)}. The early count points to ${percent(worth.returns)}.`
            : 'At these numbers the win loses money at any return rate.'}</p>
          <button className="quiet" type="button" disabled={same} onClick={() => setValues(start)}>Reset</button>
        </div>
      </div>
    </details>
  );
}

const biggest = 'The biggest assumption';

// How a case with its own model was worked out.
export function Working({ store }) {
  const { measure, method: [open, assumed], source: found, csv: raw } = store;
  return (
    <details className="method">
      <summary>How this is worked out</summary>
      <p>Every number is invented: the shop, the evidence and what happened next.</p>
      <p><b>On the day.</b> {open} It plays out 16,384 futures that fit the evidence, and a call is worth its average
        over all of them. That’s {measure[0].toLowerCase() + measure.slice(1)}</p>
      <p><b>{biggest}</b>{assumed.slice(biggest.length)}</p>
      <p><b>What happened</b> is one of those futures. I picked it by hand.</p>
      {found && <p>{found.before}<a href={found.href}>{found.text}</a>.</p>}
      <div className="actions">
        <a className="quiet" href={source + '/blob/main/src/cases.js'}>Read the model</a>
        {raw && <button className="quiet" onClick={() => saveFile(slug + '-first-test.csv', csv(), 'text/csv')}>Download the counts (.csv)</button>}
      </div>
    </details>
  );
}

export function Method({ seen }) {
  return (
    <details className="method">
      <summary>How this is worked out</summary>
      <p>Every number is invented: the shop, the test and what happened next.</p>
      <p><b>On the day.</b> The test leaves three things open: the real lift, the real return rate and how much faster
        one-tap orders come back. The model plays out 16,384 combinations that fit what the test showed. A call is
        worth its average profit over 90 days of orders, against keeping the old checkout, once every return is in.</p>
      <p><b>The biggest assumption</b> is that one-tap returns arrive up to 40% faster than usual. This early, faster
        returns look the same as more returns, so the test can’t settle it. A different number can change the best
        call.{seen && ' Try one above.'}</p>
      <p><b>What happened</b> is one of those futures. For the first shop I picked it by hand, and it’s worse than
        average. For every other shop it’s drawn at random.</p>
      <p><b>Left out:</b> repeat purchases, lost trust, support time and fraud. Most of these would make unwanted
        orders look even worse.</p>
      <p><a href={source + '/blob/main/src/engine.js'}>Read the model</a></p>
    </details>
  );
}
