import React, { Fragment } from 'react';
import { choices } from './engine.js';
import { about } from './format.js';
import { study } from './study.js';
import { calls, spread } from './words.js';

// The range, unless the call could only go one way.
function Range({ worth, sign }) {
  const [low, high] = spread(worth, sign).split(' to ');
  return low !== high && <span><i>{low}</i> to <i>{high}</i></span>;
}

export default function Worth({ store, choice, seen, strip }) {
  const { worth, actual } = study(store);
  const { sign } = store;
  const names = calls(store);
  return (
    <table className="worth">
      <caption className="sr">What each call was worth on the day, and what happened</caption>
      <thead><tr><td /><th scope="col">On the day</th><th scope="col">What happened</th></tr></thead>
      <tbody>{choices.map(key =>
        <Fragment key={key}>
          <tr className={key === choice ? 'mine' : undefined}>
            <th scope="row"><i className={`mark ${key}`} />{names[key].name}
              {key === choice && <small>Your call</small>}{key === worth.best && <small className="best">Best bet</small>}</th>
            <td><b>{about(worth[key].value, sign)}</b><Range worth={worth[key]} sign={sign} /></td>
            <td>{seen ? <b>{about(actual[key], sign)}</b> : <span className="unknown">?</span>}</td>
          </tr>
          {strip && <tr className={'strip' + (key === choice ? ' mine' : '')} aria-hidden="true"><td colSpan="3">{strip(key)}</td></tr>}
        </Fragment>)}
      </tbody>
    </table>
  );
}
