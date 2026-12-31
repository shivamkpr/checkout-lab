import React, { useState } from 'react';
import { Cover } from './Art.jsx';
import { count } from './format.js';
import { flagship } from './stores.js';

function Checkout({ name, taps, store, done, asking }) {
  const [tapped, setTapped] = useState(0);
  const placed = tapped === taps;
  const { price } = store.money;
  return (
    <section className="checkout" aria-label={name}>
      <h2>{name}</h2>
      <p className="item"><Cover record={store.record} /><span>{store.record}<b>${price}</b></span></p>
      <button className={placed ? 'placed' : 'pay'} onClick={() => setTapped(placed ? 0 : tapped + 1)}>
        {placed ? 'Order placed' : tapped ? `Confirm $${price}` : `Pay $${price}`}
      </button>
      <p className="aside" aria-live="polite">{placed ? done : tapped ? asking : 'Try it'}</p>
    </section>
  );
}

export default function Intro({ store, theirs, onStart }) {
  return (
    <main className="intro">
      <div className="pitch">
        <h1 tabIndex="-1">One-tap checkout won its test. <span>Would you ship it?</span></h1>
        <p className="lede">A record shop removed the confirm step and tested it
          on {count(2 * store.carts)} carts. The call is yours.</p>
        {theirs && <p className="theirs">A colleague already made this call. Make yours, and you’ll see theirs.</p>}
        <div className="start">
          <button className="go" onClick={onStart}>See the results</button>
          <span>A minute or two. No sign-up.</span>
        </div>
        {store === flagship && <p className="aside">Ran a test of your own? <a href="#check">See what its win can afford.</a><br />
          Looking for the 1,900 missing orders? <a href="#first-test">That’s the first test.</a></p>}
      </div>
      <div className="scene">
        <Cover record={store.record} className="backdrop" preserveAspectRatio="xMidYMid slice" />
        <Checkout name="Old checkout" taps={2} store={store} asking="Are you sure?" done="Two taps." />
        <Checkout name="One-tap" taps={1} store={store} done="One tap. Did you mean to?" />
      </div>
    </main>
  );
}
