import React, { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { csv, evaluate, stages, tests } from './experiment.js';
import { count, pct, saveFile } from './display.js';
import Cart from './Cart.jsx';
import Decision from './Decision.jsx';
import Funnel from './Funnel.jsx';
import './styles.css';

const results = tests.map(test => evaluate(test.rows));

function StudyNotes() {
  return (
    <details id="method">
      <summary>Study design &amp; raw counts</summary>
      <div className="study">
        <div>
          <h3>Who enters the test?</h3>
          <p>The store wants to know whether skipping a confirmation gets more orders from
            returning shoppers with an in-stock item, saved card and valid address. The invented
            counts mimic a 50/50 split within device before checkout loads. The two tests use
            different carts and controls. Compare arms within each test.</p>
          <p>Each cart can attempt payment once. An approval always creates an order here.
            Bars and funnel rates use eligible carts as the denominator. Approval uses attempts.
            All changes are variant minus control in percentage points (pp).</p>
        </div>
        <div>
          <h3>What can we conclude?</h3>
          <p>The replay illustrates one possible path. It never changes the counts. The second test
            gives returning shoppers a standard Pay button if the new control fails to load.</p>
          <p>The interval uses a normal approximation for independent proportions. Device checks
            use point estimates. These fixed examples teach a decision rule, not demand or revenue.
            In a real rollout, verify event logging and investigate repeat purchases, refunds and duplicate orders.</p>
        </div>
      </div>
      <div className="table-wrap" role="region" aria-label="Scrollable data table" tabIndex="0">
        <table>
          <caption>Simulated cart counts &middot; two independent experiments</caption>
          <thead><tr>{['Test', 'Device', 'Arm', 'Eligible', 'Pay shown', 'Attempts', 'Orders'].map(label =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{tests.map((test, i) => test.rows.map(row =>
            <tr key={i + row.device + row.arm}>
              <th scope="row">{test.name}</th><td>{row.device}</td><td>{row.arm}</td>
              {stages.map(key => <td key={key}>{count(row[key])}</td>)}
            </tr>))}</tbody>
        </table>
      </div>
    </details>
  );
}

function App() {
  const [index, setIndex] = useState(0);
  const [device, setDevice] = useState('All');
  const [calls, setCalls] = useState({});
  const title = useRef(null);
  const result = results[index];
  const { all, segments } = result;
  const replay = segments.find(s => s.device === device) || segments[0];
  const repaired = index === 1;

  function selectTest(next) {
    setIndex(next);
    setDevice('All');
  }

  function seeRepair() {
    selectTest(1);
    title.current.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  return (
    <>
      <header>
        <div className="wrap masthead">
          <div className="brand"><span className="disc" aria-hidden="true" />Checkout Lab</div>
          <span className="caption">Synthetic data</span>
          <button className="text-btn" onClick={() => saveFile('checkout-lab.csv', csv(), 'text/csv')}>
            Download CSV <span aria-hidden="true">&darr;</span>
          </button>
        </div>
      </header>
      <main className="wrap">
        <nav aria-label="Experiment">
          {tests.map((test, i) =>
            <button key={test.name} aria-current={i === index ? 'step' : undefined} onClick={() => selectTest(i)}>
              <span>0{i + 1}</span> {test.name}
            </button>)}
        </nav>
        <div className="hero" aria-live="polite">
          <h1 ref={title} tabIndex="-1">{repaired ?
            <><em className="gain">{count(all.orderGap)} more orders.</em> Ship it?</> :
            <>Where did <em className="loss">{count(-all.orderGap)} orders</em> go?</>}</h1>
          <p>{repaired ? 'We tested a backup Pay button against a fresh control.' :
            'Find the step where the new checkout lost them.'}{' '}
            Each group had {count(all.control.eligible)} carts across both devices.
            Banks approved <strong>{pct(all.approval.b)} of attempts</strong> in both groups.</p>
        </div>
        <div className="workspace">
          <Funnel key={index} pair={device === 'All' ? all : replay} device={device} setDevice={setDevice} />
          <Cart key={index + replay.device} segment={replay} repaired={repaired} />
        </div>
        <Decision test={tests[index]} result={result} choice={calls[index]}
          onChoose={option => setCalls({ ...calls, [index]: option })}
          onNext={repaired ? undefined : seeRepair} />
        <StudyNotes />
      </main>
      <footer className="wrap"><span>Checkout Lab &middot; Shivam Kapoor</span>
        <span>Fictional store. No real transactions.</span></footer>
    </>
  );
}

createRoot(document.getElementById('root')).render(<App />);
