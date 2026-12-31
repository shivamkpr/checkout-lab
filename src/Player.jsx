import React, { useEffect, useMemo, useRef, useState } from 'react';
import { lastDay } from './engine.js';
import { captions } from './words.js';
import { study } from './study.js';
import { Turntable } from './Art.jsx';
import Chart from './Chart.jsx';

// Most of the story is in the first month, so play that slowly.
const speed = day => day < 30 ? 14 : 48; // days per second
const pause = 1.3; // seconds on each event

export default function Player({ store, choice, state, onPlay, onEnd }) {
  const working = study(store);
  const end = lastDay(store);
  const notes = useMemo(() => captions(store, working.actual), [store]);
  const [day, setDay] = useState(state === 'done' ? end : 0);
  const section = useRef(null);

  function finish() {
    setDay(end);
    onEnd();
  }

  useEffect(() => {
    if (state !== 'playing') return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return finish();
    section.current.scrollIntoView({ behavior: 'smooth' });
    let frame;
    let last = performance.now();
    let at = 0;
    let next = 0;
    let wait = 0.9; // time to scroll here and drop the needle
    function tick(now) {
      const passed = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (wait > 0) wait -= passed;
      else if (at >= end) return finish();
      else {
        at = Math.min(end, at + passed * speed(at));
        if (next < notes.length && at >= notes[next][0]) {
          at = notes[next++][0];
          wait = pause;
        }
      }
      setDay(at);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [state]);

  const reached = state === 'ready' ? 0 : notes.filter(([at]) => day >= at).length;
  return (
    <section className={`player ${state}`} aria-label="The next 90 days" ref={section}>
      <div className="deck">
        <Turntable day={Math.floor(day)} share={day / end} state={state} />
        <div>
          <p className="now" role="status">{reached > 0 && notes[reached - 1][1]}</p>
          {state === 'playing' && <button className="quiet" onClick={finish}>Skip to the end</button>}
          {state === 'done' && <button className="quiet" onClick={onPlay}>Play it again</button>}
        </div>
      </div>
      <Chart working={working} choice={choice} day={day} state={state} />
      <ol className="log">
        {notes.map(([at, text], i) =>
          <li key={at} className={i < reached ? undefined : 'later'}><b>Day {at}</b>{text}</li>)}
      </ol>
    </section>
  );
}
