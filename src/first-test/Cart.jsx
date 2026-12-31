import React, { useState } from 'react';
import { count, points } from './display.js';
import { Cover } from '../Art.jsx';
import { Options } from './Funnel.jsx';

export default function Cart({ segment }) {
  const [arm, setArm] = useState('Control');
  const [step, setStep] = useState('cart');
  const mobile = segment.device === 'Mobile';
  const missing = mobile && arm === 'Variant';
  const standard = arm === 'Control';
  const paid = step === 'paid';
  const row = arm === 'Control' ? segment.control : segment.variant;
  const blocked = row.eligible - row.visible;
  return (
    <section className="replay" aria-label="Illustrative cart replay">
      <div className="toolbar">
        <h2>{segment.device} replay</h2>
        <Options label="Replay checkout" options={['Control', 'Variant']} value={arm}
          onChange={value => { setArm(value); setStep('cart'); }} />
      </div>
      <div className="receipt">
        <div className="store"><b>Side B Records</b><span>Your cart</span></div>
        <div className="item">
          <Cover record="Low Tide" className="sleeve" />
          <div><b>Low Tide</b><span>12-inch LP</span></div>
          <b>$28</b>
        </div>
        <div className="bill">
          <span>Standard delivery</span><span>Free</span>
          <strong>Total</strong><strong>$28</strong>
        </div>
        <div className="action" aria-live="polite">
          {missing ? <div className="missing"><span>No Pay button</span></div>
          : <button className={paid ? 'success' : 'pay'}
              onClick={() => setStep(paid ? 'cart' : standard && step === 'cart' ? 'confirm' : 'paid')}>
              {paid ? 'Order placed. Replay' : step === 'confirm' ? 'Confirm $28' :
                standard ? 'Pay $28' : 'Pay $28 in one tap'}
            </button>}
        </div>
      </div>
      <div className="replay-note" aria-live="polite">
        <p><b>{missing ? 'This shopper is stuck.' : paid ? 'A simulated order. No charge.' :
          step === 'confirm' ? 'One more step.' : standard ? 'Try the original checkout.' : 'Try one-tap checkout.'}</b>{' '}
          {missing ? 'Switch to Control to try the original checkout.' :
           paid ? 'Replay this cart or switch groups.' :
           standard ? 'This shopper has to confirm the total after tapping Pay.' :
           'A single tap places the order without a second confirmation.'}</p>
        <p>Pay was missing in <strong>{count(blocked)} of {count(row.eligible)}</strong> {segment.device.toLowerCase()} carts
          in this group. Visibility vs. control: <strong>{arm === 'Control' ? 'baseline' : points(segment.visibility.delta)}</strong>.</p>
      </div>
    </section>
  );
}
