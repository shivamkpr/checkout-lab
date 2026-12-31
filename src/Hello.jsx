import React, { useEffect, useState } from 'react';
import { Pick } from './Evidence.jsx';
import { dated } from './format.js';
import { begin, others, soFar, stop, summary, visits } from './visits.js';

const facts = [
  ['It counts', 'The days you come back and use it, the cases you finish and how many tests you check.'],
  ['It leaves out', 'Your calls, your numbers and anything you type.'],
  ['It stays here', 'Nothing gets sent. In two weeks you’ll have one line of text, and it’s up to you whether I see it.'],
];

const Facts = () => <dl className="facts">{facts.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>;

function Page({ stamp, title, lede, children }) {
  return (
    <main className="check hello">
      <div className="top">
        {stamp && <p className="stamp">{stamp}</p>}
        <h1 tabIndex="-1">{title}</h1>
        <p className="lede">{lede}</p>
      </div>
      <div className="desk">{children}</div>
    </main>
  );
}

function Ask({ name, onStart }) {
  const [blocked, setBlocked] = useState(false);
  const start = () => begin(name) ? onStart() : setBlocked(true);
  return (
    <Page title={`Hi ${name || 'there'}. Please don’t be nice.`}
      lede="I’m Shivam, and I made this. I’d like to know whether people open it again when nobody asks them to. If you never come back, that’s a useful answer too.">
      <div className="call">
        <h2>Can your browser count for two weeks?</h2>
        <p>You’ll start with a two-minute case. After that, use it only if you want to.</p>
        <button className="go" onClick={start}>Yes, count my visits</button>
        <a className="quiet" href="#one-tap">No thanks, just open it</a>
        <p role="status">{blocked && 'This browser doesn’t let the page keep anything, so it can’t count. Everything else still works.'}</p>
      </div>
      <Facts />
    </Page>
  );
}

function Counting({ count, onStop }) {
  return (
    <Page stamp={count.day ? `Day ${count.day} of 14` : 'The first day'} title="Your browser is counting." lede={soFar(count)}>
      <div className="call">
        <h2>Ready on {dated(count.ready)}</h2>
        <p>Open this page again then, and you’ll have one line to send me. There’s nothing to do before that.</p>
        <a className="go" href="#cases">Open the cases</a>
        <button className="quiet" onClick={onStop}>Stop, and delete the count</button>
      </div>
      <Facts />
    </Page>
  );
}

function Ready({ count, onStop }) {
  const [brought, setBrought] = useState(null);
  const [said, setSaid] = useState('');
  const line = brought !== null && summary(count, brought);
  async function send() {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text: line });
      await navigator.clipboard.writeText(line);
      setSaid('Copied. Paste it wherever we were talking.');
    } catch (error) {
      if (error.name !== 'AbortError') setSaid('Your browser blocked copying. Select the line above and copy it.');
    }
  }
  return (
    <Page title={`That’s two weeks${count.name && ', ' + count.name}. Thank you.`}
      lede="One question, then you’ll see everything it counted. Send it even if it’s mostly zeros. Those help the most.">
      <div className="call">
        <fieldset className="choose of-4">
          <legend>Did anyone you sent this to finish a case?</legend>
          {others.map((label, i) => <Pick key={label} name="brought" value={i} onChange={() => { setBrought(i); setSaid(''); }}><b>{label}</b></Pick>)}
          <p className="aside">If you’re not sure, say nobody.</p>
        </fieldset>
        {line && <output className="slip">{line}</output>}
        <button className="go" disabled={!line} onClick={send}>Send my count</button>
        <button className="quiet" onClick={onStop}>Delete it instead</button>
        <p role="status">{said}</p>
      </div>
      <Facts />
    </Page>
  );
}

// The page behind a tester's own link: ask, count for two weeks, then hand over one line.
export default function Hello({ name, onChange }) {
  const [count, setCount] = useState(visits);
  const end = () => { stop(); setCount('gone'); onChange(); };
  useEffect(() => { if (count === 'gone') document.querySelector('h1').focus(); }, [count]);
  if (!count) return <Ask name={name} onStart={() => { location.hash = 'one-tap'; }} />;
  if (count === 'gone') return (
    <Page title="The count is deleted." lede="Your saved calls are still here, and everything works as before.">
      <div className="call"><a className="go" href="#cases">Open the cases</a></div>
    </Page>
  );
  return count.over ? <Ready count={count} onStop={end} /> : <Counting count={count} onStop={end} />;
}
