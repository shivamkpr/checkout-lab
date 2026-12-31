import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { brand, source } from './brand.js';
import { newSeed, openStore } from './stores.js';
import { read } from './link.js';
import { study } from './study.js';
import { Wordmark } from './Art.jsx';
import Evidence from './Evidence.jsx';
import FirstTest from './first-test/FirstTest.jsx';
import Intro from './Intro.jsx';
import Result from './Result.jsx';
import './styles.css';

// The address says which shop, and the history entry says how far along you are.
// So Back, reload and shared links all work without a router.
const here = () => ({
  ...read(location.hash), step: location.hash === '#first-test' ? 'first-test' : 'intro', ...history.state,
});

const names = { evidence: 'The results', result: 'The call', 'first-test': 'Where did 1,900 orders go?' };

const opened = new Map();
function open(id) {
  if (!opened.has(id)) opened.set(id, openStore(id));
  return opened.get(id);
}

function App() {
  const [at, setAt] = useState(here);
  const [log, setLog] = useState([]);
  const first = useRef(true);
  const { id, theirs, step, choice, sure, seen } = at;
  const store = open(id);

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
    document.title = names[step] ? `${names[step]} | ${brand}` : brand;
    if (first.current) return void (first.current = false);
    document.querySelector('h1').focus({ preventScroll: true });
    scrollTo({ top: 0, behavior: 'instant' });
  }, [id, step]);

  return (
    <>
      <header>
        <a href="#one-tap" onClick={event => {
          if (event.ctrlKey || event.metaKey || event.shiftKey) return;
          event.preventDefault();
          go(null, '#one-tap');
        }}><Wordmark /></a>
        <span>An invented shop</span>
      </header>
      {step === 'intro' && <Intro key={id} store={store} theirs={theirs} onStart={() => go({ step: 'evidence' })} />}
      {step === 'evidence' && <Evidence key={id} store={store} choice={choice} sure={sure} onLock={lock} />}
      {step === 'result' && <Result key={id + choice} {...{ store, theirs, choice, sure, seen, log }}
        onSeen={() => { amend({ seen: true }); setAt(here()); }}
        onNext={() => go({ step: 'evidence' }, '#' + newSeed())}
        onBack={() => go({ step: 'evidence', choice, sure })} />}
      {step === 'first-test' && <FirstTest />}
      <footer>
        <p>The shop, the tests and the money are all invented. Nothing here is a real business result.</p>
        <p>Made by <a href="https://www.linkedin.com/in/shivamkapoor1607">Shivam Kapoor</a> with an AI coding assistant.{' '}
          <a href={source}>See the code</a>{step !== 'first-test' && <> or <a href="#first-test">the shop’s first test</a></>}.</p>
      </footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
