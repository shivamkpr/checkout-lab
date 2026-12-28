import React, { useState } from 'react';
import { count, pp } from './display.js';
import { Options } from './Funnel.jsx';

function Sleeve() {
  return (
    <svg className="sleeve" viewBox="0 0 135 100" aria-hidden="true">
      <circle cx="85" cy="50" r="49" fill="var(--ink)" />
      {[26, 30, 35, 39, 44].map(r =>
        <circle key={r} cx="85" cy="50" r={r} fill="none" stroke="var(--groove)" strokeWidth=".7" />)}
      <circle cx="85" cy="50" r="16" fill="var(--butter)" />
      <path fill="var(--orange)" d="M0 0h100v100H0z" />
      <circle cx="69" cy="36" r="21" fill="var(--butter)" />
      <path d="M0 73Q30 30 64 63T100 81V100H0Z" fill="var(--paper)" />
      <path d="M0 85Q30 43 64 74T100 90V100H0Z" fill="var(--ink)" />
      <path d="M0 89Q30 47 64 78T100 94" stroke="var(--paper)" strokeWidth="2" fill="none" />
      <text x="6" y="15" fill="var(--ink)" fontSize="10" fontWeight="900" letterSpacing="1">LOW TIDE</text>
    </svg>
  );
}

export default function Cart({ segment, repaired }) {
  const [arm, setArm] = useState(repaired ? 'Variant' : 'Control');
  const [step, setStep] = useState('cart');
  const mobile = segment.device === 'Mobile';
  const missing = mobile && !repaired && arm === 'Variant';
  const fallback = mobile && repaired && arm === 'Variant';
  const standard = arm === 'Control' || fallback;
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
        <div className="store"><span>Side B Records</span><span>Cart / 01</span></div>
        <div className="item">
          <Sleeve />
          <div><b>Low Tide</b><span>12-inch vinyl &middot; 1 LP</span></div>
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
          step === 'confirm' ? 'One more step.' : fallback ? 'The original button takes over.' :
          standard ? 'Try the original checkout.' : 'Try one-tap checkout.'}</b>{' '}
          {missing ? 'Switch to Control to try the original checkout.' :
           paid ? 'Replay this cart or switch groups.' :
           standard ? 'This shopper has to confirm the total after tapping Pay.' :
           'A single tap places the order without a second confirmation.'}</p>
        <p>Pay was missing in <strong>{count(blocked)} of {count(row.eligible)}</strong> {segment.device.toLowerCase()} carts
          in this group. Visibility vs. control: <strong>{arm === 'Control' ? 'baseline' : pp(segment.visibility.delta)}</strong>.</p>
      </div>
    </section>
  );
}
