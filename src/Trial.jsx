import React, { useState } from 'react';
import { comparison, stages, stopped, tests } from './experiment.js';
import { count } from './format.js';
import { Cover } from './Art.jsx';

const arms = { control: 'Old checkout', variant: 'One-tap' };
const devices = { All: 'All', Mobile: 'Phones', Desktop: 'Desktop' };
const steps = ['Carts', 'Pay button shown', 'Payment tried', 'Order placed'];
const ends = ['never saw a Pay button', 'saw the button and left', 'had the payment declined'];

function Switch({ label, options, value, onChange }) {
  return (
    <div className="switch" role="group" aria-label={label}>
      {Object.entries(options).map(([key, name]) =>
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>{name}</button>)}
    </div>
  );
}

function Funnel({ pair }) {
  const [step, setStep] = useState(0);
  const [before, after] = [stopped(pair.control), stopped(pair.variant)];
  return (
    <>
      <div className="stages">
        <p aria-hidden="true">{Object.entries(arms).map(([key, name]) => <span key={key} className={key}>{name}</span>)}</p>
        {stages.map((key, i) =>
          <button key={key} type="button" aria-pressed={step === i} onClick={() => setStep(i)}>
            <span>{steps[i]}</span>
            <span className="tracks" aria-hidden="true">{Object.keys(arms).map(arm =>
              <i key={arm} className={arm} style={{ width: `${100 * pair[arm][key] / pair[arm].eligible}%` }} />)}</span>
            {Object.entries(arms).map(([arm, name]) =>
              <b key={arm}><span className="sr">{name}: </span>{count(pair[arm][key])}</b>)}
          </button>)}
      </div>
      <p className="aside" aria-live="polite">{step
        ? `${count(after[step - 1])} one-tap carts ${ends[step - 1]}, against ${count(before[step - 1])} on the old checkout.`
        : 'Pick a step to see how many carts stopped there.'}</p>
    </>
  );
}

function Cart({ device, pair }) {
  const [arm, setArm] = useState('control');
  const [step, setStep] = useState('cart');
  const { eligible, visible } = pair[arm];
  const where = device === 'Desktop' ? 'desktop' : 'phone';
  const stuck = where === 'phone' && arm === 'variant';
  const paid = step === 'paid';
  return (
    <div className="try">
      <div>
        <h3>Try it on {where === 'phone' ? 'a phone' : 'desktop'}</h3>
        <Switch label="Checkout" options={arms} value={arm} onChange={next => { setArm(next); setStep('cart'); }} />
        <p className="aside" aria-live="polite">{stuck ? `This shopper can’t pay. It happened in ${count(eligible - visible)} of ${count(eligible)} phone carts.`
          : paid ? 'Order placed. No money moved.'
            : step === 'confirm' ? 'The old checkout asks once more.'
              : arm === 'control' ? 'Two taps: Pay, then confirm.' : 'One tap, and it’s ordered.'}</p>
      </div>
      <div className="receipt">
        <p className="item"><Cover record="Velvet Static" /><span>Velvet Static<b>$28</b></span></p>
        {stuck ? <p className="gone">No Pay button</p>
          : <button type="button" className={paid ? 'placed' : 'pay'}
              onClick={() => setStep(paid ? 'cart' : arm === 'control' && step === 'cart' ? 'confirm' : 'paid')}>
              {paid ? 'Order placed' : step === 'confirm' ? 'Confirm $28' : 'Pay $28'}
            </button>}
      </div>
    </div>
  );
}

// The first one-tap test. Pick who, pick a step, then try the checkout yourself.
export default function Trial() {
  const [device, setDevice] = useState('All');
  const { rows } = tests[0];
  return (
    <section className="trial" aria-label="The checkout, step by step">
      <div className="who">
        <h2>Carts left at each step</h2>
        <Switch label="Device" options={devices} value={device} onChange={setDevice} />
      </div>
      <Funnel pair={comparison(rows, device)} />
      <Cart key={device} device={device} pair={comparison(rows, device === 'Desktop' ? device : 'Mobile')} />
    </section>
  );
}
