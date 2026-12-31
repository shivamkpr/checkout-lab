import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { brand, source } from './brand.js';
import { unpack } from './check.js';
import { list, openStore } from './cases.js';
import { known, read, unsealCall, unsealResult } from './link.js';
import { arrive, counted, leave, reached } from './opening.js';
import { readRule } from './rule.js';
import { dated } from './format.js';
import { calls, keepLog, log as savedLog, open as openCall } from './saved.js';
import { newSeed } from './stores.js';
import { study } from './study.js';
import { finished, named, used, visits } from './visits.js';
import { Wordmark } from './Art.jsx';
import Calls, { Call } from './Calls.jsx';
import Cases from './Cases.jsx';
import Check from './Check.jsx';
import Evidence from './Evidence.jsx';
import Hello from './Hello.jsx';
import Intro from './Intro.jsx';
import Result from './Result.jsx';
import Rule from './Rule.jsx';
import Team, { Sealed } from './Team.jsx';
import './styles.css';

// The first case and the generated shops open with an introduction. The other cases go straight in.
const titled = id => id !== 'one-tap' && list.find(item => item.id === id);

// The address says which page, and the history entry says how far along you are.
// So Back, reload and shared links all work without a router.
function here() {
  const [page, ...parts] = location.hash.slice(1).split('/');
  const state = history.state || {};
  if (page === 'check') {
    const given = unpack(parts[0]);
    return { page, id: given ? parts.join('/') : '', given,
      theirs: given && unsealCall(parts[0], parts[1]), ended: given && unsealResult(parts[0], parts[2]) };
  }
  if (page === 'calls') {
    const saved = parts[0] && calls().find(({ id }) => id === parts[0]);
    const call = saved || state.call || openCall(parts[1]);
    return { page, id: call ? call.id : '', call, carried: Boolean(!saved && !state.call && call) };
  }
  if (page === 'rule') return { page, id: parts.join('/'), given: readRule(...parts) };
  if (page === 'cases') return { page, id: '' };
  if (page === 'hello') return { page, id: '', name: named(parts[0]) };
  const start = id => titled(id) ? 'evidence' : 'intro';
  if (page === 'team' || page === 'vote') {
    const test = unpack(parts[0]);
    const id = test || known(parts[0] || '') ? parts[0] : '';
    if (!id) return { page: 'team', id };
    return { page, id, test, step: page === 'team' ? 'collect' : test ? 'evidence' : start(id), ...state };
  }
  const call = read(page === 'first-test' ? 'orders' : location.hash);
  return { page: 'case', ...call, step: start(call.id), ...state };
}

const names = {
  evidence: 'The results', result: 'The call', cases: 'Six calls to make',
  check: 'Check my test', rule: 'Try your ship rule', calls: 'My calls', hello: 'Hello',
  team: 'Team vote', vote: 'Team vote', sealed: 'Your vote', open: 'The votes', reveal: 'What happened',
};

const mine = 'Your numbers stay in this browser. The cases are invented, and nothing in them is a real business result.';
const notes = {
  check: mine, calls: mine,
  rule: 'The 200,000 tests and the record shop are invented. The ASOS results are real.',
  poll: 'Nothing is sent to a server. The link carries the numbers, and your team’s chat carries the votes.',
};

const opened = new Map();
function open(id) {
  if (!opened.has(id)) opened.set(id, openStore(id));
  return opened.get(id);
}

function Header({ page, quiet }) {
  const mine = calls().length > 0;
  const links = [['cases', 'Cases'], ['check', 'Check my test'], ['rule', 'Ship rules'], ...(mine ? [['calls', 'My calls']] : [])];
  return (
    <header className={quiet ? 'quietly' : undefined}>
      <a href="#one-tap"><Wordmark /></a>
      {quiet && <span>An invented shop</span>}
      <nav aria-label="Main">{links.map(([key, label]) =>
        <a key={key} href={'#' + key} aria-current={key === page ? 'page' : undefined}>{label}</a>)}</nav>
    </header>
  );
}

function App({ opening }) {
  const [at, setAt] = useState(here);
  const [log, setLog] = useState(savedLog);
  const first = useRef(true);
  const { page, id, test, theirs, step, choice, sure, seen, text } = at;
  const voting = page === 'vote';
  const store = (page === 'case' || (id && !test && (voting || page === 'team'))) && open(id);
  const counting = visits();
  const hint = voting ? 'Your team is voting on this one. Make the call on your own, and you’ll get a sealed vote to send back.'
    : theirs && 'A colleague already made this call. Make yours, and you’ll see theirs.';

  function go(state, hash) {
    history.pushState(state, '', hash);
    setAt(here());
  }

  function amend(state) {
    history.replaceState({ ...history.state, ...state }, '');
  }

  function keep(calls) {
    setLog(calls);
    keepLog(calls);
  }

  function result(choice, sure, hash) {
    const { best } = study(store).worth;
    // Only the first call on a shop counts. After that you know how it went.
    if (!log.some(call => call.id === id)) keep([...log, { id, choice, sure, best }]);
    go({ step: 'result', choice, sure, seen: false }, hash);
  }

  function lock(choice, sure) {
    amend({ choice, sure });
    if (voting) go({ step: 'sealed', choice, sure, text });
    else result(choice, sure);
  }

  useEffect(() => {
    history.scrollRestoration = 'manual';
    const update = () => setAt(here());
    const using = () => used();
    addEventListener('popstate', update);
    for (const type of ['pointerdown', 'keydown', 'wheel']) addEventListener(type, using, { passive: true });
    return () => {
      removeEventListener('popstate', update);
      for (const type of ['pointerdown', 'keydown', 'wheel']) removeEventListener(type, using);
    };
  }, []);

  useEffect(() => {
    const name = page !== 'team' && step !== 'sealed' && store && titled(id)?.title || names[step] || names[page];
    document.title = name ? `${name} | ${brand}` : brand;
    if (first.current) return void (first.current = false);
    document.querySelector('h1').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  }, [page, id, step]);

  const newShop = () => go({ step: 'evidence' }, '#' + newSeed());
  return (
    <>
      <Header page={page} quiet={page === 'case' || (voting && !test)} />
      {store && step === 'intro' && <Intro key={id} store={store} hint={hint} onStart={() => go({ step: 'evidence', text })}
        explain={opening === 'explanation' && id === 'one-tap' && !hint} />}
      {store && step === 'evidence' && <Evidence key={id} {...{ store, choice, sure }}
        hint={titled(id) && hint} action={voting ? 'Seal my vote' : 'Lock it in'} onLock={lock} />}
      {store && step === 'result' && <Result key={id + choice} {...{ store, theirs, choice, sure, seen, log }}
        onSeen={() => { finished(id); reached(id); amend({ seen: true }); setAt(here()); }}
        onNew={newShop}
        onBack={() => go({ step: 'evidence', choice, sure })} />}
      {page === 'cases' && <Cases log={log} onNew={newShop} onClear={() => keep([])} />}
      {page === 'hello' && <Hello name={at.name} onChange={() => setAt(here())} />}
      {page === 'team' && <Team key={id} {...{ id, test, store, step, text, go, amend }} />}
      {voting && step === 'sealed' && <Sealed {...{ id, choice, sure, text, go }}
        onSee={store && (() => result(choice, sure, '#' + id))} />}
      {voting && test && step === 'evidence' && <Check key={id} given={test} hint={hint} onVote={lock} />}
      {page === 'check' && <Check key={id} given={at.given} theirs={at.theirs} ended={at.ended} go={go} />}
      {page === 'rule' && <Rule key={id} given={at.given} />}
      {page === 'calls' && (at.call ? <Call key={id} call={at.call} carried={at.carried} amend={amend} /> : <Calls key="list" go={go} />)}
      <footer>
        <p>{notes[test ? 'poll' : page] || 'The shop, the tests and the money are all invented. Nothing here is a real business result.'}</p>
        {counting && page !== 'hello' && <p>{counting.over ? 'Your two-week count is ready. ' : `Your browser is counting your visits until ${dated(counting.ready)}. `}
          <a href="#hello">{counting.over ? 'See it before you send it' : 'See the count'}</a></p>}
        {counting === null && counted() && (counted().done
          ? <p>You were counted for opening the first case and for finishing it. Who you are and what you chose weren’t sent.</p>
          : <p>This page counts how many people open the first case and how many finish it. It doesn’t send who you are or what you chose.{' '}
            <button className="quiet" onClick={() => { leave(); setAt(here()); }}>Don’t count me</button></p>)}
        <p>Made by <a href="https://www.linkedin.com/in/shivamkapoor1607">Shivam Kapoor</a> with an AI coding assistant.{' '}
          <a href={source}>See the code</a>.</p>
      </footer>
    </>
  );
}

arrive().then(opening => createRoot(document.getElementById('root')).render(<App opening={opening} />));
