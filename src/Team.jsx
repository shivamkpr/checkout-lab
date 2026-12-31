import React, { useState } from 'react';
import { list } from './cases.js';
import { callIt, options } from './checkwords.js';
import { choices } from './engine.js';
import { newSeed } from './stores.js';
import { study } from './study.js';
import { ballot, count, feeling, named, reveal, talk } from './team.js';
import { calls, equation } from './words.js';
import { linkTo } from './doors.js';
import { Shelf } from './Cases.jsx';
import { Lesson, Send } from './Result.jsx';

const invite = 'Make this call on your own, then paste your sealed vote here. Don’t say what you picked.';

function Pick() {
  return (
    <main className="cases">
      <div className="top">
        <h1 tabIndex="-1">Vote before you talk.</h1>
        <p className="lede">Everyone makes the call alone. Then you open the votes together, so the first person to speak
          doesn’t set the answer. Allow about 20 minutes, and pick a case your team hasn’t seen.</p>
      </div>
      <Shelf to="#team/" />
      <section className="more">
        <div>
          <h2>A shop nobody’s seen</h2>
          <p>New prices and new returns, so nobody on your team can know how it ends.</p>
          <a className="go" href={'#team/' + newSeed()}>Vote on a new shop</a>
        </div>
        <div>
          <h2>A real test</h2>
          <p>Check its numbers first, then have everyone vote. There’s no ending to open, but you’ll see who disagrees.</p>
          <a className="plain" href="#check">Check my test</a>
        </div>
      </section>
    </main>
  );
}

const names = found => found.length > 1 ? `${found.slice(0, -1).join(', ')} and ${found.at(-1)}` : found[0];

function Collect({ id, title, start, go, amend }) {
  const [text, setText] = useState(start);
  const { votes, odd, again } = count(id, text);
  const ready = votes.length > 1;
  return (
    <main className="check team">
      <div className="top">
        <p className="stamp">{title}</p>
        <h1 tabIndex="-1">Collect the votes.</h1>
        <p className="lede">Nobody sees a call until you open them all.</p>
      </div>
      <div className="desk">
        <ol className="steps">
          <li>
            <h2>Send the invite</h2>
            <p>Put it in your team’s chat. Everyone gets the same evidence, makes the call alone and pastes back one sealed line.</p>
            <div className="actions">
              <Send address={linkTo('#vote/' + id)} message={invite} copied="Invite copied. Paste it in your team’s chat.">Send the invite</Send>
              <button className="quiet" onClick={() => { amend({ text }); go({ text }, '#vote/' + id); }}>Cast your own vote</button>
            </div>
          </li>
          <li>
            <h2>Paste the votes</h2>
            <p id="chat-hint">Copy the whole chat if that’s easier. The page picks out the votes.</p>
            <textarea rows="5" value={text} aria-label="Your team’s chat" aria-describedby="chat-hint" placeholder="Vote from Priya: 7k2"
              onChange={event => setText(event.target.value)} onBlur={() => amend({ text })} />
          </li>
        </ol>
        <div className="call ballots">
          <h2 aria-live="polite">{votes.length ? `${votes.length} ${votes.length === 1 ? 'vote' : 'votes'} in` : 'No votes yet'}</h2>
          {votes.length > 0 && <ul className="tickets">{votes.map(({ name }) =>
            <li key={name}><span className="unknown" aria-hidden="true">?</span><b>{name}</b></li>)}</ul>}
          {odd.length > 0 && <p className="odd">{names(odd)}: that vote didn’t open. It may be for another case, or part of it is missing. Ask for it again.</p>}
          {again.length > 0 && <p>{names(again)} voted more than once, so the last vote counts. If that’s two people, ask one to add an initial.</p>}
          <button className="go" disabled={!ready} onClick={() => { amend({ text }); go({ step: 'open', text }); }}>Open the votes</button>
          <p className="aside">{ready ? 'Share your screen first, so everyone sees them at the same time.' : 'You need at least two.'}</p>
        </div>
      </div>
    </main>
  );
}

function Opened({ id, title, test, store, votes, text, shown, go }) {
  const picks = test ? options(test) : calls(store);
  const { headline, lede, said } = shown ? reveal(store, votes) : talk(votes, picks, Boolean(test));
  const known = shown && study(store);
  return (
    <main className="after team">
      <div className="verdict">
        <p className="stamp">{title}</p>
        <h1 tabIndex="-1">{headline}</h1>
        <p className="lede">{said || lede}</p>
        {said && <p className="aside">{lede}</p>}
      </div>
      <ol className="board">
        {choices.map(key => {
          const side = votes.filter(vote => vote.choice === key);
          const sums = known && equation(known.worth, known.actual, key, store.sign);
          return (
            <li key={key} className={key}>
              <h2>{picks[key].name}{known && known.worth.best === key && <small>Best call</small>}</h2>
              {sums && <dl>
                <div><dt>Worth that day</dt><dd>{sums.bet}</dd></div>
                <div><dt>What happened</dt><dd>{sums.result}</dd></div>
              </dl>}
              {side.length ? <ul className="tickets">{side.map(({ name, sure }) =>
                <li key={name}><b>{name}</b><span>{feeling(sure, test)}</span></li>)}</ul> : <p className="aside">Nobody</p>}
            </li>
          );
        })}
      </ol>
      {shown && <Lesson store={store} />}
      <section className="next">
        <div className="actions">
          {shown ? <a className="go" href="#team">Vote on another case</a>
            : test ? <a className="go" href={'#check/' + id}>Make the team’s call</a>
              : <button className="go" onClick={() => go({ step: 'reveal', text })}>Show what happened</button>}
          {!shown && <button className="quiet" onClick={() => go({ text })}>Add a late vote</button>}
        </div>
      </section>
    </main>
  );
}

export default function Team({ id, test, store, step, text = '', go, amend }) {
  if (!id) return <Pick />;
  const { votes } = count(id, text);
  const title = test ? callIt(test) : list.find(item => item.id === id)?.title || 'A shop nobody’s seen';
  const shown = step === 'reveal' && !test;
  return (shown || step === 'open') && votes.length > 1
    ? <Opened {...{ id, title, test, store, votes, text, shown, go }} />
    : <Collect {...{ id, title, start: text, go, amend }} />;
}

// What a voter gets instead of the result. The person running it adds theirs without the chat.
export function Sealed({ id, choice, sure, text, go, onSee }) {
  const [name, setName] = useState('');
  const [said, setSaid] = useState('');
  const line = named(name) ? ballot(id, name, { choice, sure }) : '';
  const running = text !== undefined;

  async function send(event) {
    event.preventDefault();
    if (!line) return setSaid('Add your name first.');
    if (running) return go({ text: `${text.trimEnd()}\n${line}`.trimStart() }, '#team/' + id);
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) return await navigator.share({ text: line });
      await navigator.clipboard.writeText(line);
      setSaid('Copied. Paste it where your team is talking.');
    } catch (error) {
      if (error.name !== 'AbortError') setSaid('Your browser blocked copying. Select the line above and copy it.');
    }
  }

  return (
    <main className="check team">
      <div className="top">
        <h1 tabIndex="-1">Your call is sealed.</h1>
        <p className="lede">{running ? 'Add it to the others. It stays shut until you open them all.'
          : 'Send it to your team, and keep your reasons to yourself until the votes are open.'}</p>
      </div>
      <div className="desk">
        <form className="call" onSubmit={send}>
          <div className="box"><label htmlFor="voter">Your name, as your team knows it</label>
            <span className="input"><input id="voter" autoComplete="given-name" maxLength="30" value={name}
              onChange={event => { setName(event.target.value); setSaid(''); }} /></span></div>
          {line && <output className="slip">{line}</output>}
          <button className="go">{running ? 'Add it to the votes' : 'Send my vote'}</button>
          <p role="status">{said}</p>
        </form>
        <div className="then">
          {onSee && !running && <div>
            <h2>After you’ve talked</h2>
            <p>Once the votes are open, come back for what your call was worth and how it turned out.</p>
            <button className="plain" onClick={onSee}>See how my call did</button>
          </div>}
          <div>
            <h2>Changed your mind?</h2>
            <p>Your last vote is the one that counts.</p>
            <button className="quiet" onClick={() => go({ text, step: 'evidence', choice, sure })}>Go back to the evidence</button>
          </div>
        </div>
      </div>
    </main>
  );
}
