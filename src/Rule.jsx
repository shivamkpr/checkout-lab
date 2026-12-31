import React, { useEffect, useRef, useState } from 'react';
import { faded } from './asos.js';
import { site, source } from './brand.js';
import { example, isExample, mistakes, pack } from './check.js';
import { callIt } from './checkwords.js';
import { count } from './format.js';
import { bars, lab, looks, start, TESTS, usable, wins, write, readRule } from './rule.js';
import { barName, fadedWords, lookName, ruleName, ruleReading } from './rulewords.js';
import { calls, store } from './saved.js';
import { Box, draftKey, made, typed } from './Check.jsx';
import { Pick, Row } from './Evidence.jsx';
import { Send } from './Result.jsx';

const ruleKey = 'ship-or-hold.rule';
const BATCH = 20000;

// The last real test you typed in, if there is one.
function latest() {
  const draft = store(draftKey);
  return [draft && made({ ...typed(example), ...draft }), ...calls().map(call => call.test)]
    .find(test => test && !isExample(test) && !Object.keys(mistakes(test)).length && usable(test)) || null;
}

function Choose({ legend, name, list, value, label, onChange, children }) {
  return (
    <fieldset className={'choose of-' + list.length}>
      <legend>{legend}</legend>
      {list.map(item => <Pick key={item} name={name} value={item} chosen={item === value} onChange={() => onChange(item)}><b>{label(item)}</b></Pick>)}
      {children}
    </fieldset>
  );
}

function Shares({ list }) {
  const chart = useRef(null);
  const [away, setAway] = useState(false);

  // On a phone the chart is below the choices, so keep the answer in view until you reach it.
  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting && entry.boundingClientRect.top > 0));
    watch.observe(chart.current);
    return () => watch.disconnect();
  }, []);

  const best = list.find(({ key }) => key === 'best');
  return (
    <figure className="shares" ref={chart}>
      <figcaption><h2>Share of the profit on offer</h2><p className="aside">100% is a team that always knew the truth.</p></figcaption>
      <ol>{list.map(({ key, label, share, text }) =>
        <li key={key} className={['yours', 'best'].includes(key) ? key : undefined}><span>{label}</span><b>{text}</b><i style={{ width: 100 * Math.min(1, Math.max(0, share)) + '%' }} /></li>)}</ol>
      {away && best.text && <p className="jump" aria-hidden="true"><span>Your rule <b>{list[0].text}</b> Best <b>{best.text}</b></span></p>}
    </figure>
  );
}

function Real({ rule }) {
  const found = faded(rule.bar || 95);
  const { headline, lede, note } = fadedWords(rule, found);
  const groups = [
    ['stayed', 'Passed, and still there at the end', found.stayed],
    ['back', 'Passed, then dropped back', found.back],
    ['never', 'Never passed', found.all - found.passed],
  ];
  return (
    <section className="real">
      <p className="stamp">Real tests</p>
      <h2>{headline}</h2>
      <p className="lede">{lede}</p>
      <p>{note}</p>
      <div className="dots">{groups.map(([key, label, n]) =>
        <figure key={key} className={key} style={{ flexGrow: n }}>
          <figcaption><b>{n}</b> {label}</figcaption>
          <div aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</div>
        </figure>)}</div>
      <p className="aside">One dot is one result. This can’t show what a rule would have earned, because nobody knows the real effects. ASOS doesn’t say what
        each result measures, so passing could be good news or bad. Data: <a href="https://osf.io/64jsb/">ASOS Digital Experiments Dataset</a>, CC BY 4.0,
        described in <a href="https://arxiv.org/abs/2111.10198">this paper</a>.</p>
    </section>
  );
}

export default function Rule({ given }) {
  const [rule, setRule] = useState(() => given || readRule(...(store(ruleKey) || [])) || start);
  const [cost, setCost] = useState(() => count(rule.cost));
  const [mine] = useState(() => rule.test || latest());
  const [answer, setAnswer] = useState(null);
  const first = useRef(true);
  const typedCost = Number(cost.replace(/[,\s$€£₹]/g, '') || NaN);
  const wrong = Number.isInteger(typedCost) && typedCost >= 0 && typedCost < 1e9 ? null : 'Enter a whole number, 0 or more.';
  const change = part => setRule(old => ({ ...old, ...part }));

  // Run the tests a batch at a time, so the page never freezes while you choose.
  useEffect(() => {
    if (first.current) first.current = false;
    else {
      const [, ...parts] = write(rule).split('/');
      store(ruleKey, parts);
      history.replaceState(history.state, '', '#' + write(rule));
    }
    const running = lab(rule);
    let timer = setTimeout(function next() {
      running.run(BATCH);
      if (running.done < TESTS) timer = setTimeout(next);
      else setAnswer({ rule, result: running.result() });
    });
    return () => clearTimeout(timer);
  }, [rule]);

  const settled = answer && answer.rule === rule;
  const shown = answer && ruleReading(answer.rule, answer.result);
  const [says, number, rest] = shown ? shown.says : [' keeps ', null, ' of the profit on offer.'];
  const here = location.protocol === 'file:' ? site : location.origin + location.pathname;

  return (
    <main className={'check rule' + (settled ? '' : ' running')}>
      <div className="top">
        <p className="stamp">{rule.test ? 'Your numbers, invented tests' : 'Invented tests'}</p>
        <h1 tabIndex="-1">{shown ? shown.name : ruleName(rule)}{says}{number ?? (!shown && <span className="unknown">?</span>)}{rest}</h1>
        <p className="lede" role="status">{shown ? shown.lede : `Trying it on ${count(TESTS)} tests…`}</p>
      </div>
      <div className="desk">
        <form className="numbers" onSubmit={event => event.preventDefault()}>
          <h2>Your team’s rule</h2>
          <Choose legend="How much confidence do you ask for?" name="bar" list={bars} value={rule.bar} label={barName} onChange={bar => change({ bar })} />
          <Choose legend="When do you look?" name="look" list={looks} value={rule.look} label={look => lookName[look]} onChange={look => change({ look })} />
          <h2>Your team’s tests</h2>
          <Choose legend="Out of 100 tests, how many clearly win?" name="wins" list={wins} value={rule.wins} label={String} onChange={wins => change({ wins })}>
            <p className="aside">Spotify says <a href="https://engineering.atspotify.com/2025/9/spotifys-experiments-with-learning-framework">about 12</a>.
              Luck alone would give you two or three.</p>
          </Choose>
          <Box name="cost" label="Shipping and keeping a change costs" before={rule.test ? rule.test.currency : '$'} fields={{ cost }} wrong={wrong}
            hint="Rollout, upkeep and the extra complexity. Not the build, because that’s already spent."
            set={({ cost }) => { setCost(cost); const value = Number(cost.replace(/[,\s$€£₹]/g, '') || NaN); if (Number.isInteger(value) && value >= 0 && value < 1e9) change({ cost: value }); }} />
          {mine ? <Choose legend="Whose numbers?" name="whose" list={['shop', 'mine']} value={rule.test ? 'mine' : 'shop'}
            label={item => item === 'mine' ? callIt(mine) : 'The record shop'} onChange={item => change({ test: item === 'mine' ? mine : null })} />
            : <p className="aside">These use the record shop’s traffic and margins. For your own, <a href="#check">put a test in here</a> first, then come back.</p>}
        </form>
        <div className="answers">
          <Shares list={shown ? shown.bars : ruleReading(rule, blank).bars.map(bar => ({ ...bar, text: '' }))} />
          {!rule.test && <p className="aside">This project’s first rule asked for the low end of the range to be a full point up. I hadn’t worked out what that cost.</p>}
          <div className="sheet"><p className="heads" aria-hidden="true"><span /><span>Out of 100 tests</span></p>
            {shown && shown.rows.map(row => <Row key={row.label} {...row} />)}</div>
        </div>
      </div>
      <Real rule={rule} />
      <div className="next actions">
        <Send address={`${here}#${write(rule)}`} copied={`Link copied. It opens with ${rule.test ? 'this rule and your numbers' : 'this rule'} filled in.`}>Send this to your team</Send>
        <a className="quiet" href="#check">Check a test of your own</a>
      </div>
      <details className="method">
        <summary>How this is worked out, and what it leaves out</summary>
        <p><b>The tests.</b> Each of the {count(TESTS)} has a true effect nobody sees, and 14 days of results as noisy as a test this size would be.
          An idea is as likely to hurt as to help. How much ideas vary is worked back from how often your tests clearly win.</p>
        <p><b>The money.</b> A change earns, or loses, for one year. Every change you ship also costs what you entered.</p>
        <p><b>The best rule</b> keeps the part of the measured gain that’s likely to be real, and ships if that pays. No rule that only sees the test can do better.</p>
        <p><b>Left out:</b> harm the test can’t see, such as returns that come later. If a change could do that, be stricter, or <a href="#check">work out what the win can afford</a>.
          Also left out: the time you save by stopping early, and what a test teaches you when it fails.</p>
        <p><a href={source + '/blob/main/src/rule.js'}>Read the model</a></p>
      </details>
    </main>
  );
}

const none = { share: 0, value: 0, ships: 0, losers: 0, caught: 0, missed: 0, overstated: null };
const blank = Object.fromEntries(['yours', 'best', 'any', 'first', 'wait', 'old', 'truth'].map(name => [name, none]));
