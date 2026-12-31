import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { brand, source } from './brand.js';
import { unpack } from './check.js';
import { newSeed, openStore } from './stores.js';
import { read, unsealCall, unsealResult } from './link.js';
import { readRule } from './rule.js';
import { calls, open as openCall } from './saved.js';
import { study } from './study.js';
import { Wordmark } from './Art.jsx';
import Calls, { Call } from './Calls.jsx';
import Check from './Check.jsx';
import Evidence from './Evidence.jsx';
import FirstTest from './first-test/FirstTest.jsx';
import Intro from './Intro.jsx';
import Result from './Result.jsx';
import Rule from './Rule.jsx';
import './styles.css';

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
  if (page === 'first-test') return { page, id: '' };
  return { page: 'case', ...read(location.hash), step: 'intro', ...state };
}

const names = {
  evidence: 'The results', result: 'The call', 'first-test': 'Where did 1,900 orders go?',
  check: 'Check my test', rule: 'Try your ship rule', calls: 'My calls',
};

const mine = 'Your numbers stay in this browser. The cases are invented, and nothing in them is a real business result.';
const notes = {
  check: mine, calls: mine,
  rule: 'The 200,000 tests and the record shop are invented. The ASOS results are real.',
};

const opened = new Map();
function open(id) {
  if (!opened.has(id)) opened.set(id, openStore(id));
  return opened.get(id);
}

function Header({ page }) {
  const mine = calls().length > 0;
  const links = [['check', 'Check my test'], ['rule', 'Ship rules'], ...(mine ? [['calls', 'My calls']] : [])];
  return (
    <header className={page === 'case' ? 'quietly' : undefined}>
      <a href="#one-tap"><Wordmark /></a>
      {page === 'case' && <span>An invented shop</span>}
      <nav aria-label="Main">{links.map(([key, label]) =>
        <a key={key} href={'#' + key} aria-current={key === page ? 'page' : undefined}>{label}</a>)}</nav>
    </header>
  );
}

function App() {
  const [at, setAt] = useState(here);
  const [log, setLog] = useState([]);
  const first = useRef(true);
  const { page, id, theirs, step, choice, sure, seen } = at;
  const store = page === 'case' && open(id);

  function go(state, hash) {
    history.pushState(state, '', hash);
    setAt(here());
  }

  function amend(state) {
    history.replaceState({ ...history.state, ...state }, '');
  }

  function lock(choice, sure) {
    const { best } = study(store).worth;
    // Only the first call on a shop counts. After that you know how it went.
    setLog(log => log.some(call => call.id === id) ? log : [...log, { id, choice, sure, best }]);
    amend({ choice, sure });
    go({ step: 'result', choice, sure, seen: false });
  }

  useEffect(() => {
    history.scrollRestoration = 'manual';
    const update = () => setAt(here());
    addEventListener('popstate', update);
    return () => removeEventListener('popstate', update);
  }, []);

  useEffect(() => {
    const name = names[step] || names[page];
    document.title = name ? `${name} | ${brand}` : brand;
    if (first.current) return void (first.current = false);
    document.querySelector('h1').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  }, [page, id, step]);

  return (
    <>
      <Header page={page} />
      {page === 'case' && step === 'intro' && <Intro key={id} store={store} theirs={theirs} onStart={() => go({ step: 'evidence' })} />}
      {page === 'case' && step === 'evidence' && <Evidence key={id} store={store} choice={choice} sure={sure} onLock={lock} />}
      {page === 'case' && step === 'result' && <Result key={id + choice} {...{ store, theirs, choice, sure, seen, log }}
        onSeen={() => { amend({ seen: true }); setAt(here()); }}
        onNext={() => go({ step: 'evidence' }, '#' + newSeed())}
        onBack={() => go({ step: 'evidence', choice, sure })} />}
      {page === 'check' && <Check key={id} given={at.given} theirs={at.theirs} ended={at.ended} go={go} />}
      {page === 'rule' && <Rule key={id} given={at.given} />}
      {page === 'calls' && (at.call ? <Call key={id} call={at.call} carried={at.carried} amend={amend} /> : <Calls key="list" go={go} />)}
      {page === 'first-test' && <FirstTest />}
      <footer>
        <p>{notes[page] || 'The shop, the tests and the money are all invented. Nothing here is a real business result.'}</p>
        <p>Made by <a href="https://www.linkedin.com/in/shivamkapoor1607">Shivam Kapoor</a> with an AI coding assistant.{' '}
          <a href={source}>See the code</a>{page !== 'first-test' && <> or <a href="#first-test">the shop’s first test</a></>}.</p>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
