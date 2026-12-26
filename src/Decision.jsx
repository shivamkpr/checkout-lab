import React from 'react';
import { choices, consequence, interval, note, pp, rule, saveFile } from './display.js';

function Check({ label, metric, ok }) {
  return (
    <li>
      <span>{label}</span>
      <strong>{metric ? pp(metric.delta) : 'No data'}</strong>
      <span className={ok ? 'gain' : 'loss'}>{ok ? 'Pass' : 'Stop'}</span>
    </li>
  );
}

export default function Decision({ test, result, choice, onChoose, onNext }) {
  const { all, guardrails, advance, primaryPass } = result;
  return (
    <section className="decision" aria-labelledby="decide">
      <div className="ask">
        <div>
          <h2 id="decide">Would you roll this out?</h2>
          <p>Your call applies to both devices. <a href="#checks">See the rule</a></p>
        </div>
        <div className="choices" role="group" aria-label="Your rollout decision">
          {choices.map(option =>
            <button key={option} aria-pressed={option === choice} onClick={() => onChoose(option)}>
              {option}
            </button>)}
        </div>
      </div>
      <div aria-live="polite">
        {choice && (
          <div className="result">
            <div>
              <span className="caption">Your call: {choice}</span>
              <h3>{advance ? 'The rule allows a gradual rollout.' : 'The rule says to pause.'}</h3>
              <p>{consequence(result, choice)}</p>
              <div className="links">
                {onNext && <button className="primary" onClick={onNext}>Check the repair &rarr;</button>}
                <button className="text-btn" onClick={() => saveFile(advance ? 'repair-decision.md' : 'launch-decision.md',
                  note(test, result, choice), 'text/markdown')}>Save decision (.md)</button>
              </div>
            </div>
            <div>
              <p><b>All carts:</b> {pp(all.conversion.delta)} completion. The approximate 95% interval
                is {interval(all.conversion)}. Its lower end {primaryPass ? 'clears' : 'misses'} the target.</p>
              <ul>{guardrails.map(g =>
                <React.Fragment key={g.device}>
                  <Check label={g.device + ' / Pay shown'} metric={g.visibility} ok={g.visibleOK} />
                  <Check label={g.device + ' / Approval'} metric={g.approval} ok={g.approvalOK} />
                </React.Fragment>)}</ul>
            </div>
          </div>)}
      </div>
      <p id="checks"><strong>Release rule.</strong> {rule}</p>
    </section>
  );
}
