import React, { useState } from 'react';
import { devices, outcomes, reasons, stages } from './experiment.js';
import { count, pct, pp } from './display.js';

const labels = ['Eligible carts', 'Pay button shown', 'Payment attempted', 'Order placed'];

export function Options({ label, options, value, onChange }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {options.map(o => (
        <button key={o} type="button" aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>
      ))}
    </div>
  );
}

function Rate({ label, metric, primary }) {
  return (
    <div className="rate">
      <span>{label}</span>
      <div><b>{pct(metric.a)}</b> <span aria-label="to">&rarr;</span> <b>{pct(metric.b)}</b>
        <span className={'delta ' + (primary ? (metric.delta < 0 ? 'loss' : 'gain') : '')}>
          {pp(metric.delta)}
        </span>
      </div>
    </div>
  );
}

export default function Funnel({ pair, device, setDevice }) {
  const [show, setShow] = useState('Counts');
  const [step, setStep] = useState(1);
  const before = outcomes(pair.control);
  const after = outcomes(pair.variant);
  function detail(index) {
    if (index === 0) return 'Carts with a valid address, stock and a saved card before assignment. Both groups start here.';
    return reasons[index - 1] + ': ' + count(before[index - 1]) + ' control carts and ' +
      count(after[index - 1]) + ' variant carts stopped here. ' + [
        '', 'These carts never sent a payment request.',
        'The shopper saw Pay but did not use it.',
        'These carts reached the bank. Only this group counts as a decline.',
      ][index];
  }
  return (
    <section className="funnel" aria-labelledby="funnel-title">
      <div className="toolbar">
        <h2 id="funnel-title">Checkout funnel</h2>
        <Options label="Device" options={['All', ...devices]} value={device} onChange={setDevice} />
      </div>
      <div className="legend">
        <Options label="Bar labels" options={['Counts', 'Rates']} value={show} onChange={setShow} />
        <span className="key control">Control</span><span className="key variant">Variant</span>
      </div>
      <div className="rows">
        {stages.map((key, index) => (
          <button key={key} className="stage" aria-pressed={step === index} onClick={() => setStep(index)}>
            <span className="row-label">{labels[index]}</span>
            <span className="tracks" aria-hidden="true">
              {['control', 'variant'].map(arm => (
                <span key={arm} className="track">
                  <span className={arm} style={{width: pct(100 * pair[arm][key] / pair[arm].eligible)}} />
                </span>
              ))}
            </span>
            {['control', 'variant'].map(arm => (
              <span key={arm} className="number"><span className="sr">{arm}: </span>
                {show === 'Counts' ? count(pair[arm][key]) : pct(100 * pair[arm][key] / pair[arm].eligible)}
              </span>
            ))}
          </button>
        ))}
      </div>
      <p className="stage-note" aria-live="polite">{detail(step)}</p>
      <div className="rates">
        <Rate label="Orders / eligible carts" metric={pair.conversion} primary />
        <Rate label="Orders / attempts" metric={pair.approval} />
      </div>
    </section>
  );
}
