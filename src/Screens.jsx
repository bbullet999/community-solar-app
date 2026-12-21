import { useState, useEffect } from 'react';
import * as api from './api';
import { FACILITY, FACILITY_INFO, CO2_KG, bdaHour, lifetimeKwh } from './solar';

const ICON = { payout: '$', maintenance: '⚒', production: '☀', tokens: '◈', system: 'ℹ' };

export function Alerts({ user, onRead }) {
  const [list, setList] = useState([]);
  const load = () => api.getAlerts(user.id).then(setList);
  useEffect(() => { load(); }, []);
  const mark = async () => { await api.markAlertsRead(user.id); await load(); onRead(); };
  return (
    <div className="card">
      <div className="row"><h3>Alerts</h3>{list.some(a => !a.read) && <button className="link" onClick={mark}>Mark all read</button>}</div>
      {list.length === 0 && <div className="muted">No alerts yet.</div>}
      {list.map(a => <div key={a.id} className={'alert' + (a.read ? '' : ' new')}><i>{ICON[a.type] || 'ℹ'}</i><div><b>{a.title}</b><p>{a.body}</p><p>{a.date}</p></div></div>)}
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
    <div className="card"><h3>Transfer tokens</h3>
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

export function More({ user, setUser, settings }) {
  const [sub, setSub] = useState(null);
  const items = [['facility', 'Facility details', 'Specs and environmental impact'], ['transfer', 'Transfer tokens', 'Send tokens to another resident'], ['account', 'Account and security', 'Profile, password, notifications'], ['set', 'Settings', 'Theme, demo reset, sign out']];
  if (!sub) return <div className="card">{items.map(([k, t, d]) => <button key={k} className="menu" onClick={() => setSub(k)}><span><b>{t}</b><small>{d}</small></span>›</button>)}</div>;
  return (<>
    <button className="link back" onClick={() => setSub(null)}>‹ Back</button>
    {sub === 'facility' && <Facility user={user} />}
    {sub === 'transfer' && <Transfer user={user} setUser={setUser} />}
    {sub === 'account' && <Account user={user} setUser={setUser} />}
    {sub === 'set' && settings}
  </>);
}
