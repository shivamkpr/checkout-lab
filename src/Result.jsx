import React, { useEffect, useRef, useState } from 'react';
import { choices, judge } from './engine.js';
import { about } from './format.js';
import { seal } from './link.js';
import { markdown, record } from './record.js';
import { site, slug } from './brand.js';
import { before, calls, colleague, confidence, crate, doing, equation, lesson, outcome, spread, sum, tally, verdict } from './words.js';
import { saveFile } from './save.js';
import { study } from './study.js';
import { Crate } from './Art.jsx';
import { Method, Question } from './Model.jsx';
import Player from './Player.jsx';

function Equation({ bet, luck, result, seen }) {
  const hidden = <span className="unknown">?<span className="sr"> not known yet</span></span>;
  return (
    <dl className={'equation' + (seen ? ' seen' : '')}>
      <div><dt>The bet</dt><dd>{bet}</dd></div>
      <div><dt>Luck</dt><dd>{seen ? luck : hidden}</dd></div>
      <div><dt>What happened</dt><dd>{seen ? result : hidden}</dd></div>
    </dl>
  );
}

function Worth({ store, choice, seen }) {
  const { worth, actual } = study(store);
  const names = calls(store);
  return (
    <table className="worth">
      <caption className="sr">What each call was worth on the day, and what happened</caption>
      <thead><tr><td /><th scope="col">On the day</th><th scope="col">What happened</th></tr></thead>
      <tbody>{choices.map(key =>
        <tr key={key} className={key === choice ? 'mine' : undefined}>
          <th scope="row"><i className={`mark ${key}`} />{names[key].name}
            {key === choice && <small>Your call</small>}{key === worth.best && <small className="best">Best bet</small>}</th>
          <td><b>{about(worth[key].value)}</b><span>{spread(worth[key])}</span></td>
          <td>{seen ? <b>{about(actual[key])}</b> : <span className="unknown">?</span>}</td>
        </tr>)}
      </tbody>
    </table>
  );
}

function Lesson({ store }) {
  const { f, worth } = study(store);
  const { headline, note } = lesson(store, f);
  const { lift, returns } = store.truth;
  return (
    <section className="lesson">
      <h2>{headline}</h2>
      {note && <p className="aside">{note}</p>}
      <div className="split">
        <div className="crates">
          <Crate title="Old checkout" {...crate(f.rate.old, store.usual)} />
          <Crate title="One-tap" {...crate(f.rate.old + lift, returns)} />
          <p className="aside">Out of every 100 carts.</p>
        </div>
        <div className="sum">
          <h3>The sum to do on the day</h3>
          <ol>{sum(store, worth, f).map(line => <li key={line}>{line}</li>)}</ol>
        </div>
      </div>
    </section>
  );
}

function Note({ store, choice, sure, address }) {
  const box = useRef(null);
  const [copied, setCopied] = useState('');
  const note = record(store, choice, sure);
  const text = markdown(note, address);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied('Copied.');
    } catch {
      setCopied('Your browser blocked copying. Download it instead.');
    }
  }
  return (
    <>
      <button className="plain" onClick={() => { setCopied(''); box.current.showModal(); }}>See the decision record</button>
      <dialog ref={box} aria-labelledby="note-title">
        <h2 id="note-title">{note.heading}</h2>
        <p>{note.shop}</p>
        <p>{note.summary}</p>
        {note.sections.map(({ title, lines }) =>
          <section key={title}><h3>{title}</h3><ul>{lines.map(line => <li key={line}>{line}</li>)}</ul></section>)}
        <div className="actions">
          <button className="go" onClick={copy}>Copy</button>
          <button className="plain" onClick={() => saveFile(`${slug}-${store.id}.md`, text, 'text/markdown')}>Download</button>
          <button className="quiet" onClick={() => box.current.close()}>Close</button>
          <span role="status">{copied}</span>
        </div>
      </dialog>
    </>
  );
}

export function Send({ address, children = 'Send it to a colleague', copied = 'Link copied. They’ll make the call before they see yours.' }) {
  const [sent, setSent] = useState(null);
  async function send() {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ url: address });
      await navigator.clipboard.writeText(address);
      setSent('copied');
    } catch (error) {
      if (error.name !== 'AbortError') setSent('blocked');
    }
  }
  return (
    <>
      <button className="plain" onClick={send}>{children}</button>
      <p className="sent" role="status">{sent === 'copied' && copied}
        {sent === 'blocked' && <label>Copy this link: <input readOnly value={address} onFocus={event => event.target.select()} /></label>}</p>
    </>
  );
}

export default function Result({ store, theirs, choice, sure, seen, log, onSeen, onNext, onBack }) {
  const { f, worth, actual } = study(store);
  const judged = judge(worth, actual, choice);
  const title = useRef(null);
  const known = useRef(seen);
  const [state, setState] = useState(seen ? 'done' : 'ready');
  const here = location.protocol === 'file:' ? site : location.origin + location.pathname;
  const address = `${here}#${store.id}-${seal(store.id, choice, sure)}`;

  // When the playback ends, take the reader to the verdict.
  useEffect(() => {
    if (!seen || known.current) return;
    known.current = true;
    title.current.focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, [seen]);

  return (
    <main className="after">
      <div className="verdict">
        <h1 tabIndex="-1" ref={title} key={String(seen)}>{seen ? verdict(worth, actual, judged, choice)
          : `On the day, ${doing[choice]} was worth about ${about(worth[choice].value)}.`}</h1>
        <p className="lede">{seen ? outcome(store, f, actual, choice) : before(store, worth, choice)}</p>
        <Equation {...equation(worth, actual, choice)} seen={seen} />
        {seen && <p className="aside">{confidence(worth, choice, sure)}{theirs && ' ' + colleague(worth, theirs, choice)}</p>}
        {!seen && <button className="go" disabled={state === 'playing'} onClick={() => setState('playing')}>Play the next 90 days</button>}
      </div>
      <Player store={store} choice={choice} state={state} onPlay={() => setState('playing')}
        onEnd={() => { setState('done'); if (!seen) onSeen(); }} />
      <div className="table"><Worth store={store} choice={choice} seen={seen} /></div>
      {seen && <>
        <Lesson store={store} />
        <section className="next">
          {log.length > 1 && <p>{tally(log)}</p>}
          <div className="actions">
            <button className="go" onClick={onNext}>Try a different shop</button>
            <Send address={address} />
            <Note store={store} choice={choice} sure={sure} address={address} />
            <button className="quiet" onClick={onBack}>See the evidence again</button>
            <a className="quiet" href="#check">Check a test of your own</a>
          </div>
        </section>
        <Question store={store} key={store.id} />
      </>}
      <Method seen={seen} />
    </main>
  );
}
