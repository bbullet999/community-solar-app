import { useState, useEffect } from 'react';
import * as api from './api';
import { FACILITY, RATE, DIVIDEND_PER_TOKEN, curve, liveKw, bdaHour, kwhSoFar, monthlyCredits, CO2_KG } from './solar';
import { Alerts, More } from './Screens';
import Icon from './Icon';

const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function useClock(sim) {
  const [h, setH] = useState(bdaHour());
  useEffect(() => {
    const f = () => setH(sim ? (Date.now() / 5000) % 24 : bdaHour()); f();
    const i = setInterval(f, sim ? 250 : 3000); return () => clearInterval(i);
  }, [sim]);
  return h;
}
const hhmm = h => { const m = Math.floor(h * 60); const hr = Math.floor(m / 60) % 24; return `${((hr + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')} ${hr < 12 ? 'AM' : 'PM'}`; };

function Auth({ onAuth }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: 'demo@bermudasolar.bm', password: 'solar123' });
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const flip = () => { setErr(''); setF(mode === 'login' ? { name: '', email: '', password: '' } : { name: '', email: 'demo@bermudasolar.bm', password: 'solar123' }); setMode(mode === 'login' ? 'signup' : 'login'); };
  const go = async e => {
    e.preventDefault(); setBusy(true); setErr('');
    try { onAuth(await (mode === 'login' ? api.login(f.email, f.password) : api.signup(f))); } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="auth">
      <div className="logo"><Icon n="sun" s={44} /></div>
      <h1>Bermuda Community Solar</h1>
      <p className="muted">Own a share of the island's sun.</p>
      <form onSubmit={go} className="card">
        {mode === 'signup' && <input placeholder="Full name" value={f.name} onChange={set('name')} autoComplete="name" />}
        <input type="email" placeholder="Email" value={f.email} onChange={set('email')} autoComplete="email" />
        <input type="password" placeholder="Password" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
        {err && <div className="err">{err}</div>}
        <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
        <button type="button" className="link" onClick={flip}>{mode === 'login' ? 'New resident? Create account' : 'Have an account? Sign in'}</button>
      </form>
      {mode === 'login' && <p className="muted small">Demo login is pre-filled. Demo only, simulated data.</p>}
    </div>
  );
}

function Chart({ h }) {
  const W = 320, H = 120, Y = v => H - (v / FACILITY.kw) * H * 0.95, pts = [];
  for (let t = 0; t <= 24; t += 0.25) pts.push([(t / 24) * W, Y(curve(t))]);
  const line = pts.map(p => p.join(',')).join(' '), x = (h / 24) * W;
  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} className="chart" role="img" aria-label="Solar output today">
      {[1, 0.5].map(f => <line key={f} x1="0" x2={W} y1={Y(f * FACILITY.kw)} y2={Y(f * FACILITY.kw)} className="grid-l" />)}
      <text x="2" y={Y(FACILITY.kw) - 3} className="tick">{FACILITY.kw} kW</text>
      <polygon points={`0,${H} ${line} ${W},${H}`} className="area" />
      <polyline points={line} className="line" />
      <line x1={x} x2={x} y1="0" y2={H} className="now" />
      <circle cx={x} cy={Y(curve(h))} r="4.5" className="dot" />
      {['12a', '6a', '12p', '6p', '12a'].map((t, i) => <text key={i} x={Math.min(Math.max((i / 4) * W, 10), W - 10)} y={H + 13} textAnchor="middle" className="tick">{t}</text>)}
    </svg>
  );
}

function Dashboard({ user, sim, setSim }) {
  const h = useClock(sim), kw = liveKw(h), share = user.tokens / FACILITY.tokens;
  const today = kwhSoFar(h), mine = today * share;
  return (<>
    <div className="card hero">
      <div className="muted">Welcome back, {user.name.split(' ')[0]} · {FACILITY.name}</div>
      <div className="big">{kw.toFixed(0)} <span>kW now</span></div>
      <div className="row"><span className={'pill ' + (kw > 5 ? 'on' : '')}><i className={kw > 5 ? 'pulse' : 'pulse off'} />{kw > 5 ? 'Generating' : 'Idle'}</span><span className="muted">{sim ? 'Demo clock ' : 'Bermuda time '}{hhmm(h)}</span></div>
    </div>
    <div className="grid">
      <div className="card"><div className="muted">Facility today</div><b>{Math.round(today).toLocaleString()} kWh</b></div>
      <div className="card"><div className="muted">Your share today</div><b>{mine.toFixed(1)} kWh</b></div>
      <div className="card"><div className="muted">Your output now</div><b>{(kw * share).toFixed(2)} kW</b></div>
      <div className="card"><div className="muted">Credit earned today</div><b>{money(mine * RATE)}</b></div>
      <div className="card"><div className="muted">CO₂ avoided today</div><b>{Math.round(today * CO2_KG).toLocaleString()} kg</b></div>
      <div className="card"><div className="muted">Tokens owned</div><b>{user.tokens} ({(share * 100).toFixed(2)}%)</b></div>
    </div>
    <div className="card"><div className="muted">Today's production curve</div><Chart h={h} /></div>
    <label className="toggle"><input type="checkbox" checked={sim} onChange={e => setSim(e.target.checked)} /> Demo clock: fast-forward a full day in 2 minutes</label>
  </>);
}

function Tokens({ user, setUser }) {
  const [txs, setTxs] = useState([]), [qty, setQty] = useState(5), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { api.getTransactions(user.id).then(setTxs); }, [user.tokens]);
  const buy = async () => {
    setBusy(true); setMsg('');
    try { setUser(await api.buyTokens(user.id, qty, FACILITY.price)); setMsg(`Purchased ${qty} token${qty > 1 ? 's' : ''}.`); } catch (e) { setMsg(e.message); }
    setBusy(false);
  };
  return (<>
    <div className="card hero">
      <div className="muted">Your tokens</div>
      <div className="big">{user.tokens} <span>tokens</span></div>
      <div className="row"><span>Value {money(user.tokens * FACILITY.price)}</span><span>{((user.tokens / FACILITY.tokens) * 100).toFixed(2)}% of facility</span></div>
    </div>
    <div className="card">
      <h3>Buy tokens</h3>
      <div className="row stepper">
        <button className="sq" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
        <div><b>{qty}</b> × {money(FACILITY.price)} = <b>{money(qty * FACILITY.price)}</b></div>
        <button className="sq" onClick={() => setQty(qty + 1)}>+</button>
      </div>
      <button className="btn" onClick={buy} disabled={busy}>{busy ? 'Processing…' : 'Confirm purchase'}</button>
      {msg && <div className="ok">{msg}</div>}
    </div>
    <div className="card"><h3>History</h3>
      {txs.length === 0 && <div className="muted">No purchases yet.</div>}
      {txs.map(t => <div className="row line-item" key={t.id}><span>{t.date} · {t.label}</span><b>{t.right}</b></div>)}
    </div>
  </>);
}

function Rewards({ user }) {
  const hist = monthlyCredits(user.tokens), total = hist.reduce((s, [, v]) => s + v, 0), max = Math.max(...hist.map(x => x[1]), 1);
  return (<>
    <div className="grid">
      <div className="card"><div className="muted">Bill credits (6 mo)</div><b>{money(total)}</b></div>
      <div className="card"><div className="muted">Est. annual dividend</div><b>{money(user.tokens * DIVIDEND_PER_TOKEN)}</b></div>
      <div className="card"><div className="muted">Green points</div><b>{Math.round(total * 10).toLocaleString()}</b></div>
      <div className="card"><div className="muted">Credit rate</div><b>{money(RATE)}/kWh</b></div>
    </div>
    <div className="card"><h3>Monthly bill credits</h3>
      {user.tokens === 0 && <div className="muted">Buy tokens to start earning.</div>}
      {hist.map(([m, v]) => <div className="bar" key={m}><span>{m}</span><i style={{ width: (v / max) * 100 + '%' }} /><b>{money(v)}</b></div>)}
    </div>
    <p className="muted small">Credits, dividends and points are simulated for this demo.</p>
  </>);
}

function Settings({ user, onLogout, theme, setTheme }) {
  return (<>
    <div className="card"><h3>Account</h3><div>{user.name}</div><div className="muted">{user.email}</div><div className="muted small">Member since {user.created}</div></div>
    <div className="card"><h3>Appearance</h3>
      <div className="seg">{['system', 'light', 'dark'].map(t => <button key={t} className={theme === t ? 'on' : ''} onClick={() => setTheme(t)}>{t}</button>)}</div>
    </div>
    <div className="card"><h3>Demo</h3>
      <button className="btn ghost" onClick={async () => { await api.resetDemo(); onLogout(true); }}>Reset demo data</button>
    </div>
    <button className="btn ghost" onClick={() => onLogout()}>Sign out</button>
  </>);
}

const TABS = [['dash', 'sun', 'Home'], ['tokens', 'layers', 'Tokens'], ['rewards', 'award', 'Rewards'], ['alerts', 'bell', 'Alerts'], ['more', 'menu', 'More']];

export default function App() {
  const [user, setUser] = useState(undefined), [tab, setTab] = useState('dash'), [sim, setSim] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem('bcs_theme') || 'system');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('bcs_theme', theme); }, [theme]);
  useEffect(() => { api.getSession().then(setUser); }, []);
  const [unread, setUnread] = useState(0);
  useEffect(() => { if (user) api.getAlerts(user.id).then(a => setUnread(a.filter(x => !x.read).length)); }, [user, tab]);
  const logout = async () => { await api.logout(); setUser(null); setTab('dash'); };
  if (user === undefined) return <div className="auth"><div className="logo"><Icon n="sun" s={44} /></div></div>;
  if (!user) return <Auth onAuth={setUser} />;
  return (
    <div className="shell">
      <header><span className="brand"><Icon n="sun" s={18} /> Bermuda Community Solar</span></header>
      <main>
        {tab === 'dash' && <Dashboard user={user} sim={sim} setSim={setSim} />}
        {tab === 'tokens' && <Tokens user={user} setUser={setUser} />}
        {tab === 'rewards' && <Rewards user={user} />}
        {tab === 'alerts' && <Alerts user={user} onRead={() => setUnread(0)} />}
        {tab === 'more' && <More user={user} setUser={setUser} settings={<Settings user={user} onLogout={logout} theme={theme} setTheme={setTheme} />} />}
      <p className="foot">Demo build · simulated data · not a live offering</p>
      </main>
      <nav>{TABS.map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon n={i} />{l}{k === 'alerts' && unread > 0 && <em>{unread}</em>}</button>)}</nav>
    </div>
  );
}
