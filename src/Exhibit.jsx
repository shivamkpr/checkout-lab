import React from 'react';
import { whole } from './words.js';
import { Crate } from './Art.jsx';
import Trial from './Trial.jsx';

const part = (value, all) => `${100 * value / all}%`;

// Each win as a bar, against the line it had to clear. Afterwards, how much of it was really there.
function Wins({ wins, real, line }) {
  const top = wins[0];
  return (
    <figure className="wins">
      <figcaption>{real ? <span><i className="there" />Really there <i className="luck" />Luck</span> : 'Extra orders each winning test measured'}
        <span className="needed"><i />What a test had to show to win</span></figcaption>
      <div role="img" aria-label={`${wins.length} bars, from +${top}% down to +${wins.at(-1)}%.` +
        (real ? ` The part that was really there runs from +${Math.max(...real)}% down to +${Math.min(...real)}%.` : '')}>
        {wins.map((value, i) =>
          <span key={i} style={{ height: part(value, top) }}>
            {(i === 0 || i === wins.length - 1) && <b>+{value}%</b>}
            <i style={{ height: real ? part(real[i], value) : '100%' }} />
          </span>)}
        <em style={{ bottom: part(line, top) }} />
      </div>
    </figure>
  );
}

export default function Exhibit({ wins, real, line, summary, crates, words, note }) {
  if (wins) return <Wins wins={wins} real={real} line={line} />;
  if (summary) {
    return (
      <figure className="summary">
        <figcaption>From the AI analyst</figcaption>
        <p><b>{summary.verdict}</b> {summary.text}</p>
      </figure>
    );
  }
  if (!crates) return <Trial />;
  return (
    <div className={'crates' + (crates.length === 1 ? ' one' : '')}>
      {crates.map(({ title, parts }) => <Crate key={title} title={title} parts={whole(parts)} words={words} />)}
      {note && <p className="aside">{note}</p>}
    </div>
  );
}
