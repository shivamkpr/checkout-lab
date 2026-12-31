import React from 'react';
import { list, openStore } from './cases.js';
import { calls, tally } from './words.js';
import { Cover } from './Art.jsx';

function Played({ id, call }) {
  return (
    <small className={call.choice === call.best ? 'best' : undefined}>
      <b>{calls(openStore(id))[call.choice].name}</b>{call.choice === call.best ? 'The best of the three' : 'Not the best of the three'}
    </small>
  );
}

export function Shelf({ to, log = [] }) {
  return (
    <ol className="shelf">
      {list.map(({ id, record, title, line }) => {
        const call = log.find(entry => entry.id === id);
        return (
          <li key={id}><a href={to + id}>
            <Cover record={record} />
            <b>{title}</b><span>{line}</span>
            {call && <Played id={id} call={call} />}
          </a></li>
        );
      })}
    </ol>
  );
}

export default function Cases({ log, onNew, onClear }) {
  return (
    <main className="cases">
      <div className="top">
        <h1 tabIndex="-1">Six calls to make.</h1>
        <p className="lede">About two minutes each. You make the call, then find out what it was worth and what happened.</p>
      </div>
      <Shelf to="#" log={log} />
      <section className="more">
        <div>
          <h2>A shop nobody’s seen</h2>
          <p>New prices, new returns, and a new best call each time. There’s no answer to look up.</p>
          <button className="go" onClick={onNew}>Open a new shop</button>
        </div>
        <div>
          <h2>Play it as a team</h2>
          <p>Everyone makes the call before anyone talks. Then you open the votes together.</p>
          <a className="plain" href="#team">Start a team vote</a>
        </div>
      </section>
      {log.length > 1 && <section className="so-far">
        <p>{tally(log)}</p>
        <button className="quiet" onClick={onClear}>Start again</button>
      </section>}
    </main>
  );
}
