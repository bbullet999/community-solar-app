import { useState, useEffect } from 'react';
import * as api from './api';
import { FACILITY, FACILITY_INFO, CO2_KG, RATE, monthlyCredits, bdaHour, lifetimeKwh } from './solar';
import Icon from './Icon';
import { History, Bill, Legal } from './Extra';
const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const ICON = { payout: 'dollar', maintenance: 'warn', production: 'sun', tokens: 'layers', system: 'info' };

export function Alerts({ user, onRead }) {
  const [list, setList] = useState([]);
  const load = () => api.getAlerts(user.id).then(setList);
  useEffect(() => { load(); }, []);
  const mark = async () => { await api.markAlertsRead(user.id); await load(); onRead(); };
  return (
    <div className="card">
      <div className="row"><h3>Alerts</h3>{list.some(a => !a.read) && <button className="link" onClick={mark}>Mark all read</button>}</div>
      {list.length === 0 && <div className="muted">No alerts yet.</div>}
      {list.map(a => <div key={a.id} className={'alert' + (a.read ? '' : ' new')}><i><Icon n={ICON[a.type] || 'info'} s={18} /></i><div><b>{a.title}</b><p>{a.body}</p><p>{a.date}</p></div></div>)}
    </div>
  );
}

function Facility({ user }) {
  const life = lifetimeKwh(bdaHour()), share = user.tokens / FACILITY.tokens;
  const R = ([a, b]) => <div className="row line-item" key={a}><span className="muted">{a}</span><b>{b}</b></div>;
  return (<>
    <div className="card"><h3>{FACILITY.name}</h3>{FACILITY_INFO.map(R)}</div>
    <div className="card"><h3>Environmental impact</h3>{[
      ['Lifetime generation', Math.round(life / 1000).toLocaleString() + ' MWh'],
      ['CO₂ avoided (facility)', Math.round(life * CO2_KG / 1000).toLocaleString() + ' t'],
      ['CO₂ avoided (your share)', Math.round(life * share * CO2_KG).toLocaleString() + ' kg'],
    ].map(R)}</div>
    <p className="muted small">Simulated figures. CO₂ factor of {CO2_KG} kg/kWh is an assumption.</p>
  </>);
}

function Transfer({ user, setUser }) {
  const [res, setRes] = useState([]), [to, setTo] = useState(''), [qty, setQty] = useState(1), [msg, setMsg] = useState(''), [good, setGood] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { api.listResidents(user.id).then(setRes); }, []);
  const send = async () => {
    setBusy(true); setMsg('');
    try { setUser(await api.transferTokens(user.id, to, Number(qty))); setGood(true); setMsg(`Sent ${qty} token(s).`); } catch (e) { setGood(false); setMsg(e.message); }
    setBusy(false);
  };
  return (
    <div className="card">
      <div className="muted">You have {user.tokens} tokens. Tap a resident or type an email.</div>
      <div className="chips">{res.map(r => <button key={r.id} onClick={() => setTo(r.email)}>{r.name}</button>)}</div>
      <input type="email" placeholder="Recipient email" value={to} onChange={e => setTo(e.target.value)} />
      <input type="number" min="1" max={user.tokens} value={qty} onChange={e => setQty(e.target.value)} />
      <button className="btn" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Send tokens'}</button>
      {msg && <div className={good ? 'ok' : 'err'}>{msg}</div>}
    </div>
  );
}

function Account({ user, setUser }) {
  const [name, setName] = useState(user.name), [old, setOld] = useState(''), [nw, setNw] = useState(''), [msg, setMsg] = useState('');
  const run = async f => { setMsg(''); try { const r = await f(); if (r) setUser(r); setMsg('Saved.'); } catch (e) { setMsg(e.message); } };
  const P = user.prefs || {};
  return (<>
    <div className="card"><h3>Profile</h3>
      <input value={name} onChange={e => setName(e.target.value)} /><div className="muted">{user.email}</div>
      <button className="btn" onClick={() => run(() => api.updateProfile(user.id, { name }))}>Save name</button></div>
    <div className="card"><h3>Notifications</h3>
      {[['production', 'Production alerts'], ['payouts', 'Credits and dividends'], ['maintenance', 'Maintenance notices']].map(([k, l]) =>
        <label className="sw" key={k}>{l}<input type="checkbox" checked={!!P[k]} onChange={() => run(() => api.updateProfile(user.id, { prefs: { ...P, [k]: !P[k] } }))} /></label>)}</div>
    <div className="card"><h3>Security</h3>
      <label className="sw">Two-step verification (placeholder until backend)<input type="checkbox" checked={!!user.twofa} onChange={() => run(() => api.updateProfile(user.id, { twofa: !user.twofa }))} /></label>
      <input type="password" placeholder="Current password" value={old} onChange={e => setOld(e.target.value)} />
      <input type="password" placeholder="New password (6+ characters)" value={nw} onChange={e => setNw(e.target.value)} />
      <button className="btn" onClick={() => run(async () => { await api.changePassword(user.id, old, nw); setOld(''); setNw(''); })}>Change password</button></div>
    {msg && <div className={msg === 'Saved.' ? 'ok' : 'err'}>{msg}</div>}
  </>);
}

const FAQ = [
  ['How are my bill credits calculated?', 'Each token is an equal share of the facility. Your credit is your share of the energy produced multiplied by the credit rate shown on the Rewards screen.'],
  ['How do I buy more tokens?', 'Open Tokens, choose a quantity and tap Confirm purchase.'],
  ['Can I send tokens to another resident?', 'Yes. Go to More, then Transfer tokens, and enter the resident\'s email.'],
  ['Why is production low or zero?', 'Output follows the sun. It is zero at night and can drop with cloud cover or scheduled cleaning.'],
  ['How do I change my password?', 'Go to More, then Account and security, and use Change password.'],
  ['Where are my statements?', 'Go to More, then Monthly statements. Each one can be downloaded as a CSV file.'],
];

function Statements({ user }) {
  const [open, setOpen] = useState(null);
  const rows = monthlyCredits(user.tokens).map(([m, v], i) => ({ m, v, kwh: v / RATE, no: `BCS-2026-${String(7 + i).padStart(2, '0')}-${user.id.slice(-3).toUpperCase()}` })).reverse();
  const total = rows.reduce((a, r) => a + r.v, 0), kwh = rows.reduce((a, r) => a + r.kwh, 0);
  const dl = r => {
    const t = `Statement,${r.no}\nPeriod,${r.m} 2026\nAccount,${user.email}\nTokens held,${user.tokens}\nYour share (kWh),${r.kwh.toFixed(1)}\nCredit rate ($/kWh),${RATE}\nBill credit ($),${r.v.toFixed(2)}\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' })); a.download = r.no + '.csv'; a.click();
  };
  return (<>
    <div className="grid">
      <div className="card"><div className="muted">Credits (6 mo)</div><b>{money(total)}</b></div>
      <div className="card"><div className="muted">Your energy (6 mo)</div><b>{Math.round(kwh).toLocaleString()} kWh</b></div>
    </div>
    <div className="card">
      {user.tokens === 0 && <div className="muted">Buy tokens to start receiving statements.</div>}
      {rows.map(r => (<div key={r.no}>
        <button className="menu" onClick={() => setOpen(open === r.no ? null : r.no)}>
          <span className="mt"><b>{r.m} 2026</b><small>{r.no}</small></span><b>{money(r.v)}</b>
        </button>
        {open === r.no && <div className="detail">
          {[['Tokens held', user.tokens], ['Your share', r.kwh.toFixed(1) + ' kWh'], ['Credit rate', money(RATE) + '/kWh'], ['Bill credit', money(r.v)], ['Status', 'Applied to bill']].map(([a, b]) => <div className="row" key={a}><span className="muted">{a}</span><b>{b}</b></div>)}
          <button className="btn ghost" onClick={() => dl(r)}>Download CSV</button>
        </div>}
      </div>))}
    </div>
    <p className="muted small">Simulated statements based on your current token balance.</p>
  </>);
}

function Help({ user }) {
  const [sub, setSub] = useState(''), [msg, setMsg] = useState(''), [tix, setTix] = useState([]), [st, setSt] = useState(''), [good, setGood] = useState(false), [busy, setBusy] = useState(false);
  const load = () => api.getTickets(user.id).then(setTix);
  useEffect(() => { load(); }, []);
  const send = async () => {
    setBusy(true); setSt('');
    try { const t = await api.submitTicket(user.id, sub, msg); setGood(true); setSt(`Request ${t.ref} sent.`); setSub(''); setMsg(''); load(); } catch (e) { setGood(false); setSt(e.message); }
    setBusy(false);
  };
  return (<>
    <div className="card"><h3>Frequently asked</h3>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>
    <div className="card"><h3>Contact us</h3>
      <div className="row line-item"><span className="muted">Email</span><a href="mailto:support@bermudasolar.bm">support@bermudasolar.bm</a></div>
      <div className="row line-item"><span className="muted">Phone</span><b>+1 441 000 0000</b></div>
      <div className="row"><span className="muted">Hours</span><b>Mon–Fri, 9am–5pm</b></div>
      <div className="muted small">Placeholder contact details for the demo.</div></div>
    <div className="card"><h3>Send a request</h3>
      <input placeholder="Subject" value={sub} onChange={e => setSub(e.target.value)} />
      <textarea rows="4" placeholder="How can we help?" value={msg} onChange={e => setMsg(e.target.value)} />
      <button className="btn" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Submit request'}</button>
      {st && <div className={good ? 'ok' : 'err'}>{st}</div>}</div>
    {tix.length > 0 && <div className="card"><h3>Your requests</h3>{tix.map(t => <div className="row line-item" key={t.id}><span><b>{t.ref}</b> · {t.subject}<br /><small className="muted">{t.date}</small></span><span className="tag">{t.status}</span></div>)}</div>}
  </>);
}

export function More({ user, setUser, settings }) {
  const [sub, setSub] = useState(null);
  const items = [
    ['statements', 'file', 'Monthly statements', 'Credits and energy by month'], ['facility', 'building', 'Facility details', 'Specs and environmental impact'],
    ['transfer', 'swap', 'Transfer tokens', 'Send tokens to another resident'], ['account', 'user', 'Account and security', 'Profile, password, notifications'],
    ['history', 'chart', 'Production history', 'Week, month and year output'], ['bill', 'dollar', 'Bill estimator', 'Your bill with solar credits'],
    ['legal', 'shield', 'Legal and disclosures', 'Terms, privacy and risks'], ['help', 'help', 'Help and support', 'FAQs, contact and requests'], ['set', 'cog', 'Settings', 'Theme, demo reset, sign out'],
  ];
  if (!sub) return <div className="card">{items.map(([k, i, t, d]) => <button key={k} className="menu" onClick={() => setSub(k)}><span className="mi"><Icon n={i} s={20} /></span><span className="mt"><b>{t}</b><small>{d}</small></span><Icon n="chev" s={18} /></button>)}</div>;
  return (<>
    <button className="link back" onClick={() => setSub(null)}>‹ Back to More</button>
    <h2 className="ptitle">{items.find(x => x[0] === sub)[2]}</h2>
    {sub === 'statements' && <Statements user={user} />}
    {sub === 'facility' && <Facility user={user} />}
    {sub === 'transfer' && <Transfer user={user} setUser={setUser} />}
    {sub === 'account' && <Account user={user} setUser={setUser} />}
    {sub === 'help' && <Help user={user} />}
    {sub === 'history' && <History user={user} />}
    {sub === 'bill' && <Bill user={user} />}
    {sub === 'legal' && <Legal />}
    {sub === 'set' && settings}
  </>);
}
