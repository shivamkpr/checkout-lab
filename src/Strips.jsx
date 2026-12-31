import React, { useEffect, useRef, useState } from 'react';
import { choices } from './engine.js';
import { dollars } from './format.js';
import { study } from './study.js';
import Worth from './Worth.jsx';

// Each call on one scale: the futures it could have had, the bet, and where it ended up.
export default function Strips({ store, choice, state, onEnd }) {
  const { worth, actual } = study(store);
  const box = useRef(null);
  const [stage, setStage] = useState(state === 'done' ? 'landed' : 'waiting');

  useEffect(() => {
    if (state !== 'playing') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setStage('landed');
      return void onEnd();
    }
    box.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const timers = [[700, () => setStage('sliding')], [2200, () => setStage('landed')], [3800, onEnd]]
      .map(([wait, run]) => setTimeout(run, wait));
    return () => timers.forEach(clearTimeout);
  }, [state]);

  const ends = choices.flatMap(key => [worth[key].low, worth[key].high, actual[key]]);
  const low = Math.min(0, ...ends);
  const high = Math.max(0, ...ends);
  const at = value => 3 + 94 * (value - low) / (high - low);
  const left = value => ({ left: `${at(value)}%` });
  const key = (name, label) => <span><i className={name} />{label}</span>;
  return (
    <div className={'strips ' + stage} ref={box}>
      <p className="measure"><span>{store.measure}</span>
        <span className="keys" aria-hidden="true">{key('band', 'Nine in ten futures')}{key('bet', 'The bet')}
          {stage === 'landed' && key('end', 'What happened')}</span></p>
      <Worth store={store} choice={choice} seen={stage === 'landed'} strip={key =>
        <div className="lane">
          <i className="zero" style={left(0)} />
          <i className="band" style={{ ...left(worth[key].low), width: `${at(worth[key].high) - at(worth[key].low)}%` }} />
          <i className="bet" style={left(worth[key].value)} />
          <i className="end" style={left(stage === 'waiting' ? worth[key].value : actual[key])}>{stage === 'landed' ? '' : '?'}</i>
          {key === choices.at(-1) && <span style={left(0)}>{dollars(0, false, store.sign)}</span>}
        </div>} />
    </div>
  );
}
