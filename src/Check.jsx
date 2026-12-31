import React, { useEffect, useRef, useState } from 'react';
import { currencies, example, isExample, kinds, lookAgain, mistakes, pack, review } from './check.js';
import { against, callIt, changeMind, fixed, options, reading, worth } from './checkwords.js';
import { choices } from './engine.js';
import { count, dated, iso } from './format.js';
import { Pick, Row } from './Evidence.jsx';
import { keep, newId, store } from './saved.js';

export const draftKey = 'ship-or-hold.draft';
const numbers = ['a.people', 'b.people', 'a.orders', 'b.orders', 'usual', 'earn', 'cost', 'days', 'weeks'];
const at = (test, key) => key.split('.').reduce((value, part) => value[part], test);
const show = (key, value) => /people|orders/.test(key) ? count(value) : String(value);
const parse = text => text.trim() === '' ? NaN : Number(text.replace(/[,\s%$€£₹]/g, ''));

export const typed = test => ({ ...Object.fromEntries(numbers.map(key => [key, show(key, at(test, key))])),
  name: test.name, kind: test.kind, currency: test.currency, uneven: test.uneven });
export const made = fields => {
  const value = Object.fromEntries(numbers.map(key => [key, parse(fields[key])]));
  return {
    name: fields.name.trim().slice(0, 80), kind: fields.kind, currency: fields.currency, uneven: Boolean(fields.uneven),
    a: { people: value['a.people'], orders: value['a.orders'] }, b: { people: value['b.people'], orders: value['b.orders'] },
    usual: value.usual, earn: value.earn, cost: value.cost, days: value.days, weeks: value.weeks,
  };
};

export function Box({ name, label, hint, wrong, fields, set, onPaste, before, after, hidden, wide }) {
  const id = 'in-' + name.replace('.', '-');
  return (
    <div className={'box' + (wrong ? ' wrong' : '') + (wide ? ' wide' : '')}>
      <label htmlFor={id} className={hidden ? 'sr' : undefined}>{label}</label>
      <span className="input">{before}
        <input id={id} value={fields[name]} inputMode={name === 'name' ? undefined : 'decimal'} autoComplete="off"
          aria-invalid={wrong ? true : undefined} aria-describedby={wrong || hint ? id + '-hint' : undefined} maxLength={name === 'name' ? 80 : 16}
          onFocus={event => name !== 'name' && event.target.select()} onPaste={onPaste}
          onChange={event => set({ [name]: event.target.value })} />{after}</span>
      {(wrong || hint) && <small id={id + '-hint'}>{wrong || hint}</small>}
    </div>
  );
}

function Form({ fields, set, wrong, sample, uneven }) {
  const { many, one } = kinds[fields.kind];
  // Four cells copied from a spreadsheet fill all four boxes, whichever way round they were laid out.
  function paste(event) {
    const cells = event.clipboardData.getData('text').trim().split(/[\t\n\r]+/).map(cell => cell.trim()).filter(Boolean);
    const found = cells.map(parse);
    if (cells.length !== 4 || !found.every(Number.isFinite)) return;
    event.preventDefault();
    const [w, x, y, z] = found;
    const across = x <= w && z <= y && !(y <= w && z <= x && x > y); // people, orders on each line
    const [ap, ao, bp, bo] = across ? [w, x, y, z] : [w, y, x, z];
    set({ 'a.people': count(ap), 'a.orders': count(ao), 'b.people': count(bp), 'b.orders': count(bo) });
  }
  const box = { fields, set };
  const money = <select aria-label="Currency" value={fields.currency} onChange={event => set({ currency: event.target.value })}>
    {currencies.map(sign => <option key={sign}>{sign}</option>)}</select>;
  return (
    <form className="numbers" onSubmit={event => event.preventDefault()} aria-labelledby="numbers-title">
      <h2 id="numbers-title">{sample ? 'Put your numbers in' : 'Your numbers'}</h2>
      {sample && <p className="aside">These are made up, so you can see how it works.</p>}
      <div className="arms">
        <span /><b>Old version</b><b>New version</b>
        <span>People</span>
        <Box name="a.people" label="People in the old version" hidden wrong={wrong['a.people']} onPaste={paste} {...box} />
        <Box name="b.people" label="People in the new version" hidden wrong={wrong['b.people']} onPaste={paste} {...box} />
        <span>Orders</span>
        <Box name="a.orders" label="Orders from the old version" hidden wrong={wrong['a.orders']} onPaste={paste} {...box} />
        <Box name="b.orders" label="Orders from the new version" hidden wrong={wrong['b.orders']} onPaste={paste} {...box} />
      </div>
      {uneven ? <label className="tick-box"><input type="checkbox" checked={fields.uneven} onChange={event => set({ uneven: event.target.checked })} />
        I meant to split them unevenly.</label> : <p className="aside">You can paste all four cells from a spreadsheet at once.</p>}
      <div className="pairs">
        <div className="box">
          <label htmlFor="in-kind">What undoes an order?</label>
          <span className="input"><select id="in-kind" value={fields.kind} onChange={event => set({ kind: event.target.value })}>
            {Object.entries(kinds).map(([key, kind]) => <option key={key} value={key}>{kind.many[0].toUpperCase() + kind.many.slice(1)}</option>)}</select></span>
        </div>
        <Box name="usual" label={`Your normal ${one} rate`} after="%" wrong={wrong.usual} {...box} />
        <Box name="earn" label="An order earns" before={money} wrong={wrong.earn} hint="Price, minus the product, card fees and delivery" {...box} />
        <Box name="cost" label={`A ${one} costs`} before={fields.currency} wrong={wrong.cost}
          hint={fields.kind === 'chargeback' ? 'The product, the bank’s fee and handling' : 'Fees, delivery both ways, handling and stock you can’t resell'} {...box} />
        <Box name="days" label="The test ran for" after="days" wrong={wrong.days} {...box} />
        <Box name="weeks" label={`${many[0].toUpperCase() + many.slice(1)} take about`} after="weeks" wrong={wrong.weeks} {...box} />
        <Box name="name" label="Name of the test, if you like" wide {...box} />
      </div>
    </form>
  );
}

// A marker with its label underneath.
const Post = ({ at, name = '', shift, children }) => (
  <span className={'post ' + name} style={{ left: at + '%' }}><i style={{ transform: `translateX(-${shift}%)` }}>{children}</i></span>
);

// Profit against the old version, for each rate the late orders could end up at.
function Room({ test, r }) {
  const reach = Math.max(r.limit - r.usual, 0.01);
  const low = Math.max(0, r.usual - 0.9 * reach);
  const high = Math.min(1, r.limit + 1.1 * reach);
  const [back, setBack] = useState(null);
  const now = Math.min(high, Math.max(low, back ?? r.usual));
  const values = [r.profit(low, r.high), r.profit(high, r.low), 0];
  const top = Math.max(...values);
  const bottom = Math.min(...values);
  const x = value => 100 * (value - low) / (high - low);
  const y = value => 4 + 92 * (top - value) / (top - bottom);
  const line = gain => `${x(low)} ${y(r.profit(low, gain))}L${x(high)} ${y(r.profit(high, gain))}`;
  const { many } = kinds[test.kind];
  const [limit, usual] = against(r.limit, r.usual);
  return (
    <figure className="room">
      <figcaption><h2>If {many} end up at <output>{against(now, r.limit)[0]}</output></h2>
        <p aria-live="polite">{worth(test, now)}</p></figcaption>
      <div className="field" aria-hidden="true">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">
          <path className="band" d={`M${line(r.high)}L${x(high)} ${y(r.profit(high, r.low))}L${x(low)} ${y(r.profit(low, r.low))}Z`} />
          <path className="axis" d={`M0 ${y(0)}H100`} />
          <path className="line" d={`M${line(r.lift)}`} />
        </svg>
        <i className="level" style={{ top: y(0) + '%' }}>Old version</i>
        <Post at={x(r.usual)} shift={x(r.usual) > 25 ? 85 : 0}>Normal, {usual}</Post>
        <Post at={x(r.limit)} shift={50} name="limit">Limit, {limit}</Post>
        <span className="dot" style={{ left: x(now) + '%', top: y(r.profit(now)) + '%' }} />
      </div>
      <input type="range" min={low} max={high} step={(high - low) / 200} value={now} aria-label={`Final rate of ${many}`}
        aria-valuetext={`${fixed(now)}: ${worth(test, now)}`} onChange={event => setBack(Number(event.target.value))} />
      <p className="aside">Shaded: the test’s 95% range.</p>
    </figure>
  );
}

function Decide({ test, r, onSave, voting }) {
  const list = options(test);
  const { many } = kinds[test.kind];
  const [choice, setChoice] = useState(null);
  const [sure, setSure] = useState(50);
  const [why, setWhy] = useState(null);
  const due = iso(lookAgain(test.weeks));
  function submit(event) {
    event.preventDefault();
    onSave({ choice, sure, why: (why ?? changeMind(test, choice)).trim() || changeMind(test, choice), due });
  }
  return (
    <form className="call" onSubmit={submit}>
      <fieldset className="options">
        <legend>What will you do?</legend>
        {choices.map(key => <Pick key={key} name="choice" value={key} onChange={() => setChoice(key)}>
          <b>{list[key].name}</b><span>{list[key].detail}</span></Pick>)}
      </fieldset>
      <label className="sure"><span>How sure are you that {many} will end up at {fixed(r.limit)} or less?</span>
        <output>{sure}%</output>
        <input type="range" min="5" max="95" step="5" value={sure} aria-valuetext={sure + '%'} onChange={event => setSure(Number(event.target.value))} /></label>
      {!voting && <label className="mind"><span>What would change your mind?</span>
        <textarea rows="2" maxLength="400" value={why ?? (choice ? changeMind(test, choice) : '')}
          placeholder="Pick a call and this fills itself in." onChange={event => setWhy(event.target.value)} /></label>}
      <button className="go" disabled={!choice}>{voting ? 'Seal my vote' : 'Save my call'}</button>
      {!voting && <p className="aside">You’d look again on {dated(due)}, when the last {many} should be in.</p>}
    </form>
  );
}

export default function Check({ given, theirs, ended, hint, onVote, go }) {
  const [fields, setFields] = useState(() => given ? typed(given) : { ...typed(example), ...store(draftKey) });
  const wrong = mistakes(made(fields));
  const good = useRef(given || example);
  const broken = Object.keys(wrong).length > 0;
  if (!broken) good.current = made(fields);
  const test = good.current;
  const sample = isExample(test);
  const { r, headline, lede, rows, weeks } = reading(test);

  useEffect(() => { if (!given) store(draftKey, sample ? null : fields); }, [fields]);

  function save(call) {
    const saved = {
      id: newId(), made: iso(new Date()), test, ...call,
      ...(theirs && { theirs }), ...(ended != null && { result: { back: ended, on: iso(new Date()) } }),
    };
    keep(saved);
    go({ call: saved }, '#calls/' + saved.id);
  }

  return (
    <main className={'check' + (broken ? ' stale' : '')}>
      <div className="top">
        <p className="stamp">{sample ? 'Example numbers' : !given ? 'Your numbers' : theirs ? 'Sent by a colleague' : 'From a link'}</p>
        {hint && <p className="theirs">{hint}</p>}
        {given && theirs && <p className="aside">They’ve already made the call on <b>{callIt(test)}</b>. Make yours to see it{ended != null && ', and how it turned out'}.</p>}
        <h1 tabIndex="-1">{broken ? 'Something doesn’t add up.' : headline}</h1>
        <p className="lede">{broken ? 'Fix the numbers marked below and the answer comes back.' : lede}</p>
      </div>
      <div className="desk">
        {given ? <div className="numbers"><h2>{callIt(test)}</h2>
          <Sheet rows={rows} />
          {!onVote && <button className="quiet" onClick={() => { store(draftKey, typed(test)); go(null, '#check'); }}>Try other numbers</button>}</div>
          : <Form fields={fields} wrong={wrong} sample={sample} uneven={r.split.off || test.uneven} set={change => setFields(old => ({ ...old, ...change }))} />}
        <div className="answers" inert={broken}>
          {r.lift > 0 && r.state !== 'unprofitable' && r.state !== 'split' && <Room test={test} r={r} key={pack(test)} />}
          {!given && <Sheet rows={rows} />}
          {weeks && <p className="aside">{weeks}</p>}
        </div>
      </div>
      <div className="desk decide">
        {onVote ? <div>
          <h2>Make the call on your own</h2>
          <p>You’ll get one line to send back. Your team opens all of them together, so nobody’s answer sways yours.</p>
        </div> : <div>
          <h2>Make the call before the meeting does</h2>
          <p>Write it down now and you’ll know later whether you were right or just lucky. You’ll get a one-page record,
            a link for a second opinion and a date to look again.</p>
          <p>Not sure where your team should draw the line? <a href="#rule">Try your ship rule.</a></p>
          {!broken && !r.split.off && <p>Deciding as a group? <a href={'#team/' + pack(test)}>Have everyone vote first.</a></p>}
          <p className="aside">Everything stays in this browser. No sign-up, no server, no tracking of what you type.</p>
        </div>}
        {!broken && !r.split.off ? <Decide test={test} r={r} voting={Boolean(onVote)} key={pack({ ...test, name: '' })}
          onSave={onVote ? ({ choice, sure }) => onVote(choice, sure) : save} />
          : <p className="call">{broken ? 'Fix the numbers marked above to make the call.' : 'Sort out the split first. Everything after it depends on it.'}</p>}
      </div>
    </main>
  );
}

function Sheet({ rows }) {
  return (
    <div className="sheet">
      <p className="heads" aria-hidden="true"><span>Old version</span><span>New version</span></p>
      {rows.map(row => <Row key={row.label} {...row} names={['Old version', 'New version']} />)}
    </div>
  );
}
