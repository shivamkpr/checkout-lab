import React, { useEffect, useRef, useState } from 'react';
import { judge } from './engine.js';
import { seal } from './link.js';
import { list, nextCase } from './cases.js';
import { markdown, record } from './record.js';
import { site, slug } from './brand.js';
import { before, colleague, confidence, crate, equation, lesson, opening, outcome, sum, tally, verdict } from './words.js';
import { saveFile } from './save.js';
import { study } from './study.js';
import Exhibit from './Exhibit.jsx';
import { Crate } from './Art.jsx';
import { Method, Question, Working } from './Model.jsx';
import Player from './Player.jsx';
import Strips from './Strips.jsx';
import Worth from './Worth.jsx';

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

export function Lesson({ store }) {
  const { f, worth } = study(store);
  const { headline, note } = store.lesson || lesson(store, f);
  const { lift, returns } = store.truth;
  return (
    <section className="lesson">
      <h2>{headline}</h2>
      {note && <p className="aside">{note}</p>}
      <div className="split">
        {store.lesson ? <Exhibit {...store.lesson.figure} />
          : <div className="crates">
              <Crate title="Old checkout" parts={crate(f.rate.old, store.usual)} />
              <Crate title="One-tap" parts={crate(f.rate.old + lift, returns)} />
              <p className="aside">Out of every 100 carts.</p>
            </div>}
        <div className="sum">
          <h3>The sum to do on the day</h3>
          <ol>{(store.lesson ? store.lesson.sum(worth) : sum(store, worth, f)).map(line => <li key={line}>{line}</li>)}</ol>
        </div>
      </div>
    </section>
  );
}

// From one case to the next, then on to shops nobody has seen.
function Onward({ id, log, onNew }) {
  const next = list.some(item => item.id === id) && nextCase(id, log.map(call => call.id));
  return next ? <a className="go" href={'#' + next.id}>Next: {next.title}</a>
    : <button className="go" onClick={onNew}>Try a shop nobody’s seen</button>;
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

export function Send({ address, message = '', children = 'Send it to a colleague', copied = 'Link copied. They’ll make the call before they see yours.' }) {
  const [sent, setSent] = useState(null);
  async function send() {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ url: address, ...(message && { text: message }) });
      await navigator.clipboard.writeText(message ? `${message}\n${address}` : address);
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

export default function Result({ store, theirs, choice, sure, seen, log, onSeen, onNew, onBack }) {
  const { f, worth, actual } = study(store);
  const own = Boolean(store.settle);
  const judged = judge(worth, actual, choice);
  const title = useRef(null);
  const known = useRef(seen);
  const [state, setState] = useState(seen ? 'done' : 'ready');
  const here = location.protocol === 'file:' ? site : location.origin + location.pathname;
  const address = `${here}#${store.id}-${seal(store.id, choice, sure)}`;

  function end() {
    setState('done');
    if (!seen) onSeen();
  }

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
        <h1 tabIndex="-1" ref={title} key={String(seen)}>{seen ? verdict(worth, actual, judged, choice, store.wrong)
          : opening(store, worth, choice)}</h1>
        <p className="lede">{seen ? outcome(store, f, actual, choice) : before(store, worth, choice)}</p>
        <Equation {...equation(worth, actual, choice, store.sign)} seen={seen} />
        {seen && <p className="aside">{confidence(worth, choice, sure, store)}{theirs && ' ' + colleague(worth, theirs, choice, store)}</p>}
        {!seen && <button className="go" disabled={state === 'playing'} onClick={() => setState('playing')}>
          {own ? 'Find out what happened' : 'Play the next 90 days'}</button>}
      </div>
      {own ? <Strips store={store} choice={choice} state={state} onEnd={end} />
        : <>
            <Player store={store} choice={choice} state={state} onPlay={() => setState('playing')} onEnd={end} />
            <div className="table"><Worth store={store} choice={choice} seen={seen} /></div>
          </>}
      {seen && <>
        <Lesson store={store} />
        <section className="next">
          {log.length > 1 && <p>{tally(log)}</p>}
          <div className="actions">
            <Onward id={store.id} log={log} onNew={onNew} />
            <Send address={address} />
            <Note store={store} choice={choice} sure={sure} address={address} />
            <button className="quiet" onClick={onBack}>See the evidence again</button>
            <a className="quiet" href="#check">Check a test of your own</a>
          </div>
        </section>
        {!own && <Question store={store} key={store.id} />}
      </>}
      {own ? <Working store={store} /> : <Method seen={seen} />}
    </main>
  );
}
