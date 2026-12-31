import React, { useMemo } from 'react';
import { choices, HORIZON } from './engine.js';
import { count } from './format.js';
import { short } from './words.js';

const thousands = value => (value < 0 ? '\u2212' : value > 0 ? '+' : '') +
  (Math.abs(value) < 1000 ? '$' + count(Math.abs(value)) : '$' + count(Math.abs(value) / 1000) + 'k');

function scale({ spread, actual }) {
  const values = choices.flatMap(choice =>
    [...spread[choice].flatMap(day => [day.low, day.high]), ...actual.paths[choice]]);
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const room = (high - low) * 0.05;
  const least = (high - low) / 6;
  const power = 10 ** Math.floor(Math.log10(least));
  const step = [1, 2, 5, 10].find(n => n * power >= least) * power;
  const ticks = [];
  for (let value = Math.ceil((low - room) / step) * step; value <= high + room; value += step) ticks.push(value || 0);
  return { top: high + room, bottom: low - room, ticks };
}

// Move labels apart so they never sit on top of each other.
function separate(labels, gap = 7) {
  labels.sort((a, b) => a.top - b.top);
  labels.forEach((label, i) => { if (i) label.top = Math.max(label.top, labels[i - 1].top + gap); });
  labels.reduceRight((below, label) => label.top = Math.min(label.top, below - gap), 98 + gap);
  return labels;
}

// The lines are drawn in a stretched 100 by 100 square, and the words are laid over it in HTML,
// so the chart fits any screen without squashing its text.
export default function Chart({ working, choice, day, state }) {
  const { spread, actual } = working;
  const end = spread[choice].length - 1;
  const { shapes, ticks, y } = useMemo(() => {
    const { top, bottom, ticks } = scale(working);
    const y = value => 100 * (top - value) / (top - bottom);
    const points = values => values.map((value, d) => `${(100 * d / end).toFixed(2)} ${y(value).toFixed(2)}`);
    const line = values => 'M' + points(values).join('L');
    const fan = spread[choice];
    return {
      y, ticks,
      shapes: {
        fan: line(fan.map(d => d.high)) + 'L' + points(fan.map(d => d.low)).reverse().join('L') + 'Z',
        mean: line(fan.map(d => d.mean)),
        ...Object.fromEntries(choices.map(key => [key, line(actual.paths[key])])),
      },
    };
  }, [working, choice]);

  const at = 100 * day / end;
  const now = values => values[Math.floor(day)] + (values[Math.ceil(day)] - values[Math.floor(day)]) * (day % 1);
  const labels = state === 'ready'
    ? [{ key: 'mean', text: 'Average', left: 100, top: y(spread[choice][end].mean) }]
    : separate(choices.map(key => ({ key, text: short[key], left: at, top: y(now(actual.paths[key])) })));

  return (
    <figure className={`chart ${state} for-${choice}`}>
      <figcaption>
        <h2>Profit against keeping the old checkout</h2>
        <p>Shaded: where nine in ten futures for <b>{short[choice]}</b> fall. Dashed: their average.</p>
      </figcaption>
      <div className="plot" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="fan" d={shapes.fan} /></svg>
        {ticks.map(value =>
          <span key={value} className={value ? 'tick' : 'tick zero'} style={{ top: y(value) + '%' }}><i>{thousands(value)}</i></span>)}
        <span className="last" style={{ left: 100 * HORIZON / end + '%' }}><i>Last orders</i></span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><path className="mean" d={shapes.mean} /></svg>
        {state !== 'ready' && <svg viewBox="0 0 100 100" preserveAspectRatio="none"
          style={{ clipPath: `inset(-9px ${100 - at}% -9px -9px)` }}>
          {choices.map(key => <path key={key} className={`line ${key}`} d={shapes[key]} />)}
        </svg>}
        {labels.map(({ key, text, left, top }) =>
          <span key={key} className={`tag ${key}`} style={{ left: left + '%', top: top + '%' }}>{text}</span>)}
      </div>
      <div className="days" aria-hidden="true">
        {[0, 30, 60, 90, end].map(d => <span key={d} style={{ left: 100 * d / end + '%' }}>{d ? d : 'Day 0'}</span>)}
      </div>
    </figure>
  );
}
