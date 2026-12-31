import React, { useRef, useState } from 'react';
import { isExample, kinds, pack, review } from './check.js';
import { callIt, ending, fixed, note, options, pattern, text, theirCall } from './checkwords.js';
import { reminder } from './calendar.js';
import { dated, iso } from './format.js';
import { sealCall, sealResult } from './link.js';
import { site, slug } from './brand.js';
import { calls, carry, forget, keep, restore } from './saved.js';
import { saveFile } from './save.js';
import { Send } from './Result.jsx';

export const base = () => location.protocol === 'file:' ? site : location.origin + location.pathname;
const file = call => slug + '-' + (callIt(call.test).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'test');

function Copy({ text: content }) {
  const [said, setSaid] = useState('');
  async function copy() {
    try { await navigator.clipboard.writeText(content); setSaid('Copied.'); } catch { setSaid('Your browser blocked copying. Download it instead.'); }
  }
  return <><button className="plain" onClick={copy}>Copy the record</button><span role="status">{said}</span></>;
}

function Remind({ call }) {
  const { test, due, id } = call;
  const [whole, setWhole] = useState(true);
  const { many } = kinds[test.kind];
  function save() {
    saveFile(file(call) + '.ics', reminder({
      id, day: due, title: `Check the ${many}: ${callIt(test)}`,
      note: `You said: ${call.why}\nPut in the final rate to see whether your call held up.`,
      link: `${base()}#calls/${id}${whole ? '/' + carry(call) : ''}`,
    }), 'text/calendar');
  }
  return (
    <div className="remind">
      <h2>Look again on {dated(due)}</h2>
      <p>The last {many} should be in by then.</p>
      <button className="go" onClick={save}>Add it to my calendar</button>
      <label className="tick-box"><input type="checkbox" checked={whole} onChange={event => setWhole(event.target.checked)} />
        <span>Put this call in the reminder’s link, so it opens on any device. Anyone who can read the entry could open it.</span></label>
    </div>
  );
}

function Finish({ call, onDone }) {
  const { many } = kinds[call.test.kind];
  const [wrong, setWrong] = useState('');
  function submit(event) {
    event.preventDefault();
    const back = Number(new FormData(event.currentTarget).get('back').replace(/[%\s]/g, '') || NaN);
    if (!(back >= 0 && back <= 100)) return setWrong('Enter a percentage from 0 to 100.');
    onDone({ back: Math.round(back * 100) / 100, on: iso(new Date()) });
  }
  return (
    <form className="finish" onSubmit={submit} noValidate>
      <h2>What happened?</h2>
      <p>When the {many} are in, enter the final rate for the new version{call.choice === 'ship' ? '' : ', from the people who saw it in the test'}.</p>
      <div className={'box' + (wrong ? ' wrong' : '')}><label htmlFor="back">Final rate of {many}</label>
        <span className="input"><input id="back" name="back" inputMode="decimal" autoComplete="off" aria-describedby="back-hint" aria-invalid={wrong ? true : undefined} />%</span>
        <small id="back-hint">{wrong || `Your normal rate was ${fixed(review(call.test).usual)}.`}</small></div>
      <button className="plain">See how it went</button>
    </form>
  );
}

export function Call({ call: opened, carried, amend }) {
  const [call, setCall] = useState(opened);
  const title = useRef(null);
  const { test, choice, sure, theirs, result } = call;
  const { heading, summary, sections } = note(call);
  const end = result && ending(call);
  const all = calls();
  const kept = all.some(({ id }) => id === call.id);
  const about = pattern(all);
  const link = `${base()}#check/${pack(test)}/${sealCall(pack(test), choice, sure)}`;

  function finish(result) {
    const next = { ...call, result };
    keep(next);
    setCall(next);
    amend({ call: next });
    setTimeout(() => { title.current.focus({ preventScroll: true }); scrollTo({ top: 0 }); });
  }

  return (
    <main className="check saved">
      <div className="top">
        <p className="stamp">{isExample(test) ? 'Example numbers' : 'Your numbers'}</p>
        <h1 tabIndex="-1" ref={title}>{end ? end.headline : heading}</h1>
        <p className="lede">{end ? end.lede : summary}</p>
        {end && <>
          <dl className="equation seen">{end.sums.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <p className="aside">A month, against the old version. {end.said} {about && about.done > 1 ? about.lede : 'One result can’t tell you whether you’re a good judge. About 20 can.'}</p>
        </>}
        {theirs && <p className="theirs">{theirCall(theirs, choice)}</p>}
        {!kept && !carried && <p className="theirs">This browser didn’t save it, so it’ll be gone when you close the page. Copy the record or add the reminder.</p>}
      </div>
      <div className="desk">
        <div className="paper">
          {sections.filter(({ title }) => title !== 'What happened').map(({ title, lines }) =>
            <section key={title}><h2>{title}</h2><ul>{lines.map(line => <li key={line}>{line}</li>)}</ul></section>)}
          <div className="actions"><Copy text={text(call)} />
            <button className="quiet" onClick={() => saveFile(file(call) + '.md', text(call), 'text/markdown')}>Download</button></div>
        </div>
        <div className="then">
          {!result && <Remind call={call} />}
          <div className="second">
            <h2>{end ? 'Would they have called it?' : 'Get a second opinion'}</h2>
            <p>{end ? 'Send it without the ending. They make the call, then see how it turned out.' : 'They get the same numbers and make the call before they see yours.'} The numbers travel in the link.</p>
            <div className="actions"><Send address={end ? `${link}/${sealResult(pack(test), result.back)}` : link}>{end ? 'Turn it into a case' : 'Send it to a colleague'}</Send></div>
            {!end && <p>Deciding as a group? <a href={'#team/' + pack(test)}>Have everyone vote first.</a></p>}
          </div>
          {!result && <Finish call={call} onDone={finish} />}
        </div>
      </div>
      <div className="actions after-call"><a className="go" href="#check">Check another test</a><a className="plain" href="#calls">See all my calls</a></div>
    </main>
  );
}

export default function Calls({ go }) {
  const [list, setList] = useState(calls);
  const [said, setSaid] = useState('');
  const [sure, setSure] = useState(null);
  const waiting = list.filter(call => !call.result).sort((a, b) => a.due.localeCompare(b.due));
  const done = list.filter(call => call.result);
  const about = pattern(list);
  const today = iso(new Date());
  const open = call => event => { event.preventDefault(); go({ call }, '#calls/' + call.id); };

  async function bring(event) {
    const [picked] = event.target.files;
    event.target.value = '';
    if (!picked) return;
    const added = restore(await picked.text());
    setSaid(added === null ? 'That file isn’t a backup from here.' : `Opened ${added} ${added === 1 ? 'call' : 'calls'}.`);
    setList(calls());
  }

  const Item = ({ call }) => (
    <li><a href={'#calls/' + call.id} onClick={open(call)}><b>{callIt(call.test)}</b>
      <span>{options(call.test)[call.choice].name}, {call.sure}% sure the win holds</span></a>
      <span className={!call.result && call.due <= today ? 'due' : undefined}>
        {call.result ? ending(call).headline.split('. ')[0] : call.due <= today ? 'Ready to finish' : 'Look again ' + dated(call.due)}</span>
      <button className="quiet" aria-label={`Delete ${callIt(call.test)}`} onClick={() => sure === call.id ? (forget(call.id), setList(calls()), setSure(null)) : setSure(call.id)}>
        {sure === call.id ? 'Really delete?' : 'Delete'}</button></li>
  );
  return (
    <main className="check history">
      <div className="top">
        <p className="stamp">Your own tests</p>
        <h1 tabIndex="-1">{about ? about.headline : list.length ? 'Nothing finished yet.' : 'You haven’t saved a call yet.'}</h1>
        <p className="lede">{about ? about.lede : list.length ? 'Come back when the late orders are in. Enter the final rate, and you’ll see whether the win held.'
          : 'Check a test, make the call and it’s kept here. After about 20, you’ll know whether you’re as good a judge as you feel.'}</p>
      </div>
      {waiting.length > 0 && <section className="list"><h2>Waiting for the evidence</h2><ul>{waiting.map(call => <Item key={call.id} call={call} />)}</ul></section>}
      {done.length > 0 && <section className="list"><h2>Finished</h2><ul>{done.map(call => <Item key={call.id} call={call} />)}</ul></section>}
      <div className="actions after-call">
        <a className="go" href="#check">Check a test</a>
        {list.length > 0 && <button className="plain" onClick={() => saveFile(`${slug}-calls.json`, JSON.stringify(list, null, 1), 'application/json')}>Save a backup</button>}
        <label className="quiet file">Open a backup<input type="file" accept="application/json,.json" onChange={bring} /></label>
        <span role="status">{said}</span>
      </div>
      <p className="aside">Your calls live in this browser and nowhere else. Some browsers clear them after a week without a visit, so keep a backup or add the reminder to your calendar.</p>
    </main>
  );
}
