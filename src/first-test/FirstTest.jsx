import React, { useState } from 'react';
import { csv, evaluate, stages, tests } from '../experiment.js';
import { slug } from '../brand.js';
import { saveFile } from '../save.js';
import { count, pct } from './display.js';
import Cart from './Cart.jsx';
import Decision from './Decision.jsx';
import Funnel from './Funnel.jsx';
import './styles.css';

const test = tests[0];
const result = evaluate(test.rows);

function StudyNotes() {
  return (
    <details>
      <summary>Study design and raw counts</summary>
      <div className="study">
        <div>
          <h3>Who enters the test?</h3>
          <p>The shop wants to know whether skipping a confirmation gets more orders from
            returning shoppers with an in-stock item, saved card and valid address. The invented
            counts mimic a 50/50 split within device before checkout loads. The two tests use
            different carts, so compare groups within a test.</p>
          <p>Each cart can attempt payment once. An approval always creates an order here.
            Bars and funnel rates use eligible carts as the denominator. Approval uses attempts.</p>
        </div>
        <div>
          <h3>What can we conclude?</h3>
          <p>The replay shows one possible path. It never changes the counts. After this test the
            shop added a standard Pay button for when one-tap fails to load, then tested again.</p>
          <p>The interval uses a normal approximation for independent proportions. Device checks
            use point estimates. Neither test looks at returns, which is where the next one starts.</p>
        </div>
      </div>
      <div className="table-wrap" role="region" aria-label="Scrollable data table" tabIndex="0">
        <table>
          <caption>Simulated cart counts from both tests</caption>
          <thead><tr>{['Test', 'Device', 'Group', 'Eligible', 'Pay shown', 'Attempts', 'Orders'].map(label =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{tests.map(({ name, rows }) => rows.map(row =>
            <tr key={name + row.device + row.arm}>
              <th scope="row">{name}</th><td>{row.device}</td><td>{row.arm}</td>
              {stages.map(key => <td key={key}>{count(row[key])}</td>)}
            </tr>))}</tbody>
        </table>
      </div>
      <button className="text-btn" onClick={() => saveFile(slug + '-tests.csv', csv(), 'text/csv')}>Download the counts (.csv)</button>
    </details>
  );
}

export default function FirstTest() {
  const [device, setDevice] = useState('All');
  const [choice, setChoice] = useState(null);
  const { all, segments } = result;
  const replay = segments.find(s => s.device === device) || segments[0];
  return (
    <main className="first">
      <div className="hero">
        <h1 tabIndex="-1">Where did {count(-all.orderGap)} orders go?</h1>
        <p className="lede">Before one-tap won, it lost. This was the shop’s first try. Each group
          had {count(all.control.eligible)} carts, and banks approved {pct(all.approval.b)} of payments
          in both. Find the step where the new checkout lost its orders.</p>
      </div>
      <div className="workspace">
        <Funnel pair={device === 'All' ? all : replay} device={device} setDevice={setDevice} />
        <Cart key={replay.device} segment={replay} />
      </div>
      <Decision test={test} result={result} choice={choice} onChoose={setChoice} />
      <StudyNotes />
    </main>
  );
}
