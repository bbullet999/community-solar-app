import { useState, useEffect } from 'react';
import * as api from './api';
import Icon from './Icon';
import { FACILITY, liveKw, bdaHour } from './solar';
const money = n => '$' + n.toLocaleString('en-US', { maximumFractionDigits: 0 });

export default function Admin({ onLogout }) {
  const [tab, setTab] = useState('ov'), [d, setD] = useState(null), [q, setQ] = useState('');
  const load = () => api.adminData().then(setD);
  useEffect(() => { load(); }, []);
  if (!d) return <div className="auth"><div className="logo"><Icon n="sun" s={44} /></div></div>;
  const R = d.residents, sold = R.reduce((a, u) => a + u.tokens, 0), pend = R.filter(u => u.status === 'pending').length, open = d.tickets.filter(t => t.status === 'Open').length;
  const list = R.filter(u => (u.name + u.email).toLowerCase().includes(q.toLowerCase()));
  const act = async f => { await f(); load(); };
  const TABS = [['ov', 'chart', 'Overview'], ['res', 'user', 'Residents'], ['req', 'help', 'Requests']];
  return (
    <div className="shell">
      <header>
        <span className="hd-logo"><Icon n="sun" s={20} /></span>
        <span className="hd-title"><small>Dept. of Energy</small><b>Admin console</b></span>
        <button className="link" onClick={onLogout}>Sign out</button>
      </header>
      <main>
        {tab === 'ov' && <>
          <div className="grid">
            {[['Residents', R.length], ['Pending verification', pend], ['Tokens sold', sold.toLocaleString()], ['Tokens remaining', (FACILITY.tokens - sold).toLocaleString()], ['Revenue', money(sold * FACILITY.price)], ['Live output', Math.round(liveKw(bdaHour())) + ' kW'], ['Open requests', open], ['Facility', FACILITY.kw + ' kW']].map(([a, b]) => <div className="card" key={a}><div className="muted">{a}</div><b>{b}</b></div>)}
          </div>
          <div className="card"><div className="muted">Tokens sold: {((sold / FACILITY.tokens) * 100).toFixed(1)}% of {FACILITY.tokens.toLocaleString()}</div><div className="meter"><i style={{ width: Math.min(100, (sold / FACILITY.tokens) * 100) + '%' }} /></div></div>
        </>}
        {tab === 'res' && <>
          <input placeholder="Search residents" value={q} onChange={e => setQ(e.target.value)} />
          <div className="card">{list.map(u => <div className="line-item" key={u.id}>
            <div className="row"><b>{u.name}</b><span className="tag">{u.status === 'pending' ? 'Pending' : 'Verified'}</span></div>
            <div className="muted small">{u.email} · {u.tenure || 'Own'} · {u.tokens} tokens</div>
            {u.address && <div className="muted small">{u.address} · Acct {u.utility}</div>}
            {u.status === 'pending' && <button className="btn" onClick={() => act(() => api.verifyResident(u.id))}>Verify resident</button>}
          </div>)}</div>
        </>}
        {tab === 'req' && <div className="card"><h3>Support requests</h3>
          {d.tickets.length === 0 && <div className="muted">No requests yet.</div>}
          {d.tickets.map(t => <div className="line-item" key={t.id}>
            <div className="row"><b>{t.ref} · {t.subject}</b><span className="tag">{t.status}</span></div>
            <div className="muted small">{t.name} · {t.date}</div><div>{t.message}</div>
            {t.status === 'Open' && <button className="btn ghost" onClick={() => act(() => api.resolveTicket(t.id))}>Mark resolved</button>}
          </div>)}</div>}
      </main>
      <nav>{TABS.map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon n={i} />{l}</button>)}</nav>
    </div>
  );
}
