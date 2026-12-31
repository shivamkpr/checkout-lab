import React from 'react';
import { brand } from './brand.js';

/* ---------- Covers ---------- */

// Drawn in a 100 by 100 square, so they scale from a thumbnail to half a screen.
const waves = ([, sun, light, dark]) => <>
  <circle cx="69" cy="36" r="21" fill={sun} />
  <path d="M0 73Q30 30 64 63T100 81V100H0Z" fill={light} />
  <path d="M0 85Q30 43 64 74T100 90V100H0Z" fill={dark} />
  <path d="M0 89Q30 47 64 78T100 94" stroke={light} strokeWidth="2" fill="none" />
</>;

const bus = ([, lit, body, dark]) => <>
  <circle cx="82" cy="20" r="8" fill={lit} />
  <rect x="-6" y="34" width="92" height="44" rx="9" fill={body} />
  {[6, 26, 46, 66].map((x, i) =>
    <rect key={x} x={x} y="42" width="14" height="16" rx="2" fill={i === 2 ? dark : lit} />)}
  <path d="M-6 67h92" stroke={dark} strokeWidth="2" />
  {[20, 66].map(x => <circle key={x} cx={x} cy="79" r="8" fill={dark} stroke={lit} strokeWidth="3" />)}
</>;

const peaks = ([, sun, near, far]) => <>
  <circle cx="26" cy="27" r="13" fill={sun} />
  <path d="M20 100 62 22 104 100z" fill={far} /><path d="M62 22 104 100H74z" fill={near} />
  <path d="M-12 100 24 52 60 100z" fill={near} /><path d="M24 52 60 100H34z" fill={far} />
</>;

const signal = ([, ...colors]) => [94, 78, 62, 46, 30, 14].map((r, i) =>
  <circle key={r} cx="6" cy="96" r={r} fill={colors[i % 3]} />);

const rain = ([, cloud, drop]) => <>
  {Array.from({ length: 30 }, (_, i) =>
    <path key={i} d={`M${(i * 37) % 112} ${42 + (i * 23) % 56}l-5 12`} stroke={drop} strokeWidth="2.6" strokeLinecap="round" />)}
  <path d="M16 44a14 14 0 0 1 9-26 20 20 0 0 1 38-4 15 15 0 0 1 21 30z" fill={cloud} />
</>;

const wheels = ([, a, b, c]) => [[30, 62, 27, a], [71, 38, 21, b], [74, 80, 13, c]].map(([x, y, r, color]) =>
  <g key={x}><circle cx={x} cy={y} r={r} fill={color} />
    <circle cx={x} cy={y} r={r * 0.62} fill="none" stroke={c === color ? a : c} strokeWidth="2.4" strokeDasharray={`${r * 0.3} ${r * 0.18}`} />
    <circle cx={x} cy={y} r={r * 0.18} fill={c === color ? a : c} /></g>);

const bars = ([, ...colors]) => Array.from({ length: 13 }, (_, i) => {
  const width = 22 + (i * 47) % 66;
  return <rect key={i} x={(100 - width) / 2} y={9 + i * 6.4} width={width} height="3.8" rx="1.9" fill={colors[i % 3]} />;
});

const moon = ([field, disc, ground]) => <>
  <circle cx="52" cy="44" r="29" fill={disc} /><circle cx="64" cy="36" r="24" fill={field} />
  <path d="M0 82Q50 70 100 82V100H0Z" fill={ground} />
</>;

const [ink, paper, orange, butter, blue, green, rust, sky, rose] =
  ['ink', 'paper', 'orange', 'butter', 'blue', 'green', 'rust', 'sky', 'rose'].map(name => `var(--${name})`);

const covers = {
  'Low Tide': [waves, orange, butter, paper, ink],
  'Night Bus': [bus, blue, butter, orange, ink],
  'Glass Harbor': [peaks, sky, paper, blue, ink],
  'Slow Signal': [signal, butter, rust, orange, ink],
  'Copper Rain': [rain, green, paper, orange],
  'Quiet Engines': [wheels, rose, ink, rust, butter],
  'Salt Radio': [signal, blue, sky, paper, orange],
  'Small Weather': [rain, sky, paper, blue],
  'Velvet Static': [bars, ink, rose, orange, butter],
  'Tin Moon': [moon, ink, butter, green],
  'Paper Lions': [waves, green, orange, butter, ink],
  'Long Shadow': [peaks, orange, butter, rust, ink],
  'Blue Hour': [moon, blue, rose, ink],
};

export function Cover({ record, className, ...rest }) {
  const [draw, ...colors] = covers[record];
  return (
    <svg className={className} viewBox="0 0 100 100" aria-hidden="true" {...rest}>
      <path fill={colors[0]} d="M0 0h100v100H0z" />{draw(colors)}
    </svg>
  );
}

/* ---------- The name, with the "or" as a record ---------- */

export function Wordmark() {
  const [, left, right] = brand.match(/^(.+) or (.+)$/) || [null, brand];
  if (!right) return <span className="wordmark">{brand}</span>;
  return (
    <span className="wordmark" aria-label={brand} role="img">
      {left}
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="20" fill="var(--ink)" /><circle cx="20" cy="20" r="12.5" fill="var(--orange)" />
        <text x="20" y="24.6" textAnchor="middle" fontSize="14" fontWeight="750" fill="var(--ink)">or</text>
      </svg>
      {right}
    </span>
  );
}

/* ---------- The turntable: 90 days as one side of a record ---------- */

// The arm drops at the outer groove on day 0 and reaches the inner one on the last day.
export function Turntable({ day, share, state }) {
  const arm = state === 'ready' ? 0 : 13.8 + 22.6 * share;
  return (
    <svg className={'turntable ' + state} viewBox="0 0 224 200" aria-hidden="true">
      <circle cx="98" cy="100" r="96" fill="var(--ink)" />
      <g className="spin">
        {[88, 80, 72, 64, 56, 48].map((r, i) =>
          <circle key={r} cx="98" cy="100" r={r} fill="none" stroke="#fff" strokeOpacity={i % 2 ? 0.16 : 0.26}
            strokeWidth="1" strokeDasharray={`${r * 1.9} ${r * 0.4} ${r * 0.8} ${r * 0.2}`} />)}
        <circle cx="98" cy="100" r="37" fill="var(--orange)" />
        <path d="M98 63a37 37 0 0 1 32 18.5" stroke="var(--butter)" strokeWidth="5" fill="none" />
      </g>
      <text x="98" y="92" textAnchor="middle" fontSize="13" fontWeight="650" fill="var(--ink)">Day</text>
      <text x="98" y="118" textAnchor="middle" fontSize="27" fontWeight="750" fill="var(--ink)">{day}</text>
      <g className="arm" style={{ transform: `rotate(${arm}deg)` }}>
        <path d="M202 26V134" stroke="var(--groove)" strokeWidth="5" strokeLinecap="round" />
        <rect x="195" y="126" width="14" height="20" rx="3" fill="var(--rust)" />
      </g>
      <circle cx="202" cy="26" r="13" fill="var(--paper)" stroke="var(--groove)" strokeWidth="5" />
    </svg>
  );
}

/* ---------- A crate of 100 ---------- */

export function Crate({ title, parts, words = ['kept', 'sent back', 'never ordered'] }) {
  const [kept, back] = parts;
  return (
    <figure className="crate">
      <figcaption><b>{title}</b></figcaption>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {Array.from({ length: 100 }, (_, i) => {
          const at = { cx: 5 + (i % 10) * 10, cy: 5 + Math.floor(i / 10) * 10 };
          if (i >= kept + back) return <circle key={i} {...at} r="1.1" fill="var(--groove)" />;
          if (i >= kept) return <circle key={i} {...at} r="3.2" fill="none" stroke="var(--rust)" strokeWidth="1.6" />;
          return <g key={i}><circle {...at} r="4.1" fill="var(--ink)" /><circle {...at} r="1.5" fill="var(--orange)" /></g>;
        })}
      </svg>
      <p>{parts.map((n, i) => n > 0 && <span key={i}>{i > 0 && <i>, </i>}<b className={i === 1 ? 'lost' : undefined}>{n}</b> {words[i]}</span>)}</p>
    </figure>
  );
}
