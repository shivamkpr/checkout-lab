import React, { useEffect, useRef, useState } from 'react';
import { choices } from './engine.js';
import { levels } from './link.js';
import { calls, evidence } from './words.js';
import { study } from './study.js';
import { Cover } from './Art.jsx';
import Exhibit from './Exhibit.jsx';

// Two figures side by side, or one on its own. Open a row to see where they come from.
export function Row({ label, note, how, old, tap, value, names = ['Old checkout', 'One-tap'] }) {
  return (
    <details className="row">
      <summary>
        <span className="label">{label}{note && <small>{note}</small>}</span>
        {value ? <b className="figure only">{value}</b> : <>
          <span className="figure"><span className="sr">{names[0]}: </span>{old}</span>
          <b className="figure"><span className="sr">{names[1]}: </span>{tap === '?' ? <span className="unknown">?</span> : tap}</b>
        </>}
      </summary>
      <p>{how}</p>
    </details>
  );
}

export function Pick({ name, value, chosen, onChange, children }) {
  return (
    <label className="pick">
      <input type="radio" name={name} value={value} defaultChecked={chosen} onChange={onChange} required />
      {children}
    </label>
  );
}

function Sheet({ names, rows }) {
  return (
    <div className="sheet">
      {names && <p className="heads" aria-hidden="true">{names.map(name => <span key={name}>{name}</span>)}</p>}
      {rows.map(row => <Row key={row.label} names={names} {...row} />)}
    </div>
  );
}

// Every case shows the same things: who, what happened, the figures, two people, and the call.
function shown(store) {
  if (store.settle) return store;
  const { headline, lede, rows, kept, returned, voices } = evidence(store, study(store).f);
  return {
    headline, lede, voices, shop: store.record, subject: `${store.format}, $${store.money.price}`,
    sheets: [{ names: ['Old checkout', 'One-tap'], rows: [...rows, kept, returned] }],
  };
}

function Call({ store, choice, sure, onLock }) {
  const options = calls(store);
  function lock(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    onLock(form.get('choice'), Number(form.get('sure')));
  }
  return (
    <form className="call" onSubmit={lock}>
      <fieldset className="options">
        <legend>What would you do?</legend>
        {choices.map(key =>
          <Pick key={key} name="choice" value={key} chosen={key === choice}>
            <b>{options[key].name}</b><span>{options[key].detail}</span>
          </Pick>)}
      </fieldset>
      <fieldset className="levels">
        <legend>How sure are you that it’s the best of the three?</legend>
        {levels.map((level, i) =>
          <Pick key={level} name="sure" value={i} chosen={i === sure}><b>{level}</b></Pick>)}
      </fieldset>
      <button className="go">Lock it in</button>
    </form>
  );
}

export default function Evidence({ store, theirs, choice, sure, onLock }) {
  const { shop, subject, headline, lede, figure, sheets, voices } = shown(store);
  const call = useRef(null);
  const [jump, setJump] = useState(false);

  // Work out the bets while you read, so locking one in feels instant on a slow phone.
  useEffect(() => {
    const timer = setTimeout(() => {
      const working = study(store);
      return [working.worth, working.spread, working.actual];
    }, 600);
    return () => clearTimeout(timer);
  }, [store]);

  // On a phone the call sits below the evidence, so offer a shortcut until it's in view.
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setJump(!entry.isIntersecting && entry.boundingClientRect.top > 0));
    watch.observe(call.current);
    return () => watch.disconnect();
  }, []);

  return (
    <main className={'evidence' + (figure ? ' own' : '')}>
      <div className="found">
        <p className="shop"><Cover record={store.record} /><span><b>{shop}</b>{subject}</span></p>
        <h1 tabIndex="-1">{headline}</h1>
        <p className="lede">{lede}</p>
        {theirs && <p className="theirs">A colleague already made this call. Make yours, and you’ll see theirs.</p>}
        {figure && <Exhibit {...figure} />}
        {sheets.map((sheet, i) => <Sheet key={i} {...sheet} />)}
        <div className="voices">
          {voices.map(({ name, role, says }) =>
            <figure key={name}>
              <blockquote>{says}</blockquote>
              <figcaption><b>{name}</b>, {role}</figcaption>
            </figure>)}
        </div>
      </div>
      <div className="side" ref={call}><Call store={store} choice={choice} sure={sure} onLock={onLock} /></div>
      {jump && <p className="jump"><button className="go" onClick={() => {
        call.current.scrollIntoView();
        call.current.querySelector('input').focus({ preventScroll: true });
      }}>Make the call</button></p>}
    </main>
  );
}
