import { useState, useEffect } from 'react';
import * as api from './api';
import { FACILITY, RATE, DIVIDEND_PER_TOKEN, curve, liveKw, bdaHour, kwhSoFar, monthlyCredits, CO2_KG, CRYPTO } from './solar';
import { Alerts, More } from './Screens';
import Icon from './Icon';
import Admin from './Admin';
import { Verify, Tour } from './Extra';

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
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const run = async fn => { setBusy(true); setErr(''); try { onAuth(await fn()); } catch (x) { setErr(x.message); } setBusy(false); };
  const fill = (email, password) => { setMode('login'); setErr(''); setF({ name: '', email, password }); };
  const go = e => { e.preventDefault(); run(() => mode === 'login' ? api.login(f.email, f.password) : api.signup({ ...f, agree })); };
  const sample = () => { setMode('signup'); setAgree(true); setErr(''); setF({ name: 'Sam Rivera', email: 'sam' + (100 + Math.floor(Math.random() * 900)) + '@example.bm', password: 'solar123', address: '12 Harbour Road, Paget', utility: '44-1029-8831', tenure: 'Rent' }); };
  return (
    <div className="login">
      <div className="lhero" style={{ backgroundImage: 'url(./hero.jpg)' }}>
        <div className="lshade" />
        <div className="lcopy"><div className="logo sm"><Icon n="sun" s={26} /></div><h1>Bermuda Community Solar</h1><p>Own a share of the island's sun.</p></div>
      </div>
      <div className="card lcard">
        <b className="muted small">Try the demo</b>
        <div className="qrow">
          <button className="btn" disabled={busy} onClick={() => fill('demo@bermudasolar.bm', 'solar123')}>Resident</button>
          <button className="btn ghost" disabled={busy} onClick={sample}>New resident</button>
          <button className="btn ghost" disabled={busy} onClick={() => fill('admin@energy.bm', 'admin123')}>Admin</button>
        </div>
        <div className="or"><span>or use your email</span></div>
        <form onSubmit={go} className="lform">
          {mode === 'signup' && <>
            <input placeholder="Full name" value={f.name} onChange={set('name')} autoComplete="name" />
            <input placeholder="Home address" value={f.address || ''} onChange={set('address')} autoComplete="street-address" />
            <input placeholder="Utility account number" value={f.utility || ''} onChange={set('utility')} />
            <select value={f.tenure || 'Own'} onChange={set('tenure')}><option>Own</option><option>Rent</option><option>Apartment / condo</option></select></>}
          <input type="email" placeholder="Email" value={f.email} onChange={set('email')} autoComplete="email" />
          <input type="password" placeholder="Password" value={f.password} onChange={set('password')} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
          {mode === 'signup' && <label className="sw small"><span>I agree to the Terms, Privacy Policy and Risk Disclosures (see More → Legal after signing in)</span><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /></label>}
          {err && <div className="err">{err}</div>}
          <button className="btn" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
          <button type="button" className="link" onClick={() => { setErr(''); setMode(mode === 'login' ? 'signup' : 'login'); }}>{mode === 'login' ? 'New resident? Create account' : 'Have an account? Sign in'}</button>
        </form>
      </div>
      <p className="muted small center">Demo only · simulated data</p>
    </div>
  );
}

function SunArc({ h }) {
  const f = (h - 6.5) / 13, up = f > 0 && f < 1, c = Math.min(1, Math.max(0, f));
  const x = 110 - 90 * Math.cos(Math.PI * c), y = 104 - 90 * Math.sin(Math.PI * c), d = 'M20 104 A90 90 0 0 1 200 104';
  return (
    <svg viewBox="0 0 220 122" className="arc" role="img" aria-label={up ? 'Sun position today' : 'The sun is down'}>
      <path d={d} pathLength="1" className="arc-track" />
      <path d={d} pathLength="1" className="arc-done" strokeDasharray={`${c} 1`} />
      <line x1="8" x2="212" y1="104" y2="104" className="arc-hz" />
      {up && <><circle cx={x} cy={y} r="17" className="sun-glow" /><circle cx={x} cy={y} r="8" className="sun-dot" /></>}
      <text x="20" y="119" className="arc-t">6:30 AM</text><text x="200" y="119" textAnchor="end" className="arc-t">7:30 PM</text>
      {!up && <text x="110" y="84" textAnchor="middle" className="arc-t">The sun is down</text>}
    </svg>
  );
}

function Chart({ h }) {
  const W = 320, H = 120, Y = v => H - (v / FACILITY.kw) * H * 0.95, pts = [];
  for (let t = 0; t <= 24; t += 0.25) pts.push([(t / 24) * W, Y(curve(t))]);
  const line = pts.map(p => p.join(',')).join(' '), x = (h / 24) * W;
  return (
    <svg viewBox={`0 0 ${W} ${H + 16}`} className="chart" role="img" aria-label="Solar output today"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#F59E0B" stopOpacity=".55" /><stop offset="1" stopColor="#F59E0B" stopOpacity="0" /></linearGradient></defs>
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
  const sky = h < 6.5 || h > 19.5 ? 'linear-gradient(160deg,#0B1F3A,#17365f)' : h < 9 || h > 17 ? 'linear-gradient(160deg,#0B1F3A,#0E6F8C 55%,#d97706 160%)' : 'linear-gradient(160deg,#0B3D5C,#0E8FB0)';
  const today = kwhSoFar(h), mine = today * share;
  return (<>
    <div className="card hero">
      <div className="muted">Welcome back, {user.name.split(' ')[0]} · {FACILITY.name}</div>
      <SunArc h={h} /><div className="big">{kw.toFixed(0)} <span>kW now</span></div><div className="muted">{Math.round((kw / FACILITY.kw) * 100)}% of {FACILITY.kw} kW capacity</div>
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
  const [txs, setTxs] = useState([]), [qty, setQty] = useState(5), [step, setStep] = useState(0), [card, setCard] = useState({ num: '', exp: '', cvc: '' }), [method, setMethod] = useState('card'), [coin, setCoin] = useState('USDC'), [phase, setPhase] = useState(0), [msg, setMsg] = useState(''), [good, setGood] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { api.getTransactions(user.id).then(setTxs); }, [user.tokens]);
  const digits = card.num.replace(/\D/g, ''), total = qty * FACILITY.price, pending = user.status === 'pending';
  const amt = (total / CRYPTO[coin].rate).toFixed(CRYPTO[coin].dp);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const payCrypto = async () => {
    setMsg(''); setBusy(true); setPhase(1); await wait(1800); setPhase(2); await wait(1800);
    try { setUser(await api.buyTokens(user.id, qty, FACILITY.price, coin)); setGood(true); setMsg(`Payment of ${amt} ${coin} confirmed. ${qty} token${qty > 1 ? 's' : ''} added.`); setStep(0); } catch (e) { setGood(false); setMsg(e.message); }
    setPhase(0); setBusy(false);
  };
  const pay = async () => {
    setMsg('');
    if (digits.length !== 16 || !/^\d\d\/\d\d$/.test(card.exp) || card.cvc.length < 3) { setGood(false); return setMsg('Enter a 16-digit card, expiry as MM/YY, and a 3-digit CVC.'); }
    setBusy(true);
    try { setUser(await api.buyTokens(user.id, qty, FACILITY.price, 'card ••' + digits.slice(-4))); setGood(true); setMsg(`Payment of ${money(total)} approved. ${qty} token${qty > 1 ? 's' : ''} added.`); setStep(0); setCard({ num: '', exp: '', cvc: '' }); } catch (e) { setGood(false); setMsg(e.message); }
    setBusy(false);
  };
  return (<>
    <div className="card hero">
      <div className="muted">Your tokens</div>
      <div className="big">{user.tokens} <span>tokens</span></div>
      <div className="row"><span>Value {money(user.tokens * FACILITY.price)}</span><span>{((user.tokens / FACILITY.tokens) * 100).toFixed(2)}% of facility</span></div>
    </div>
    <div className="card">
      <h3>{step === 0 ? 'Buy tokens' : 'Payment'}</h3>
      {step === 0 ? <>
        <div className="row stepper">
          <button className="sq" onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
          <div><b>{qty}</b> × {money(FACILITY.price)} = <b>{money(total)}</b></div>
          <button className="sq" onClick={() => setQty(qty + 1)}>+</button>
        </div>
        <button className="btn" disabled={pending} onClick={() => { setMsg(''); setStep(1); }}>{pending ? 'Awaiting verification' : 'Continue to payment'}</button>
      </> : <>
        <div className="row"><span className="muted">{qty} token{qty > 1 ? 's' : ''}</span><b>{money(total)}</b></div>
        <div className="seg">{[['card', 'Card'], ['crypto', 'Crypto']].map(([k, l]) => <button key={k} className={method === k ? 'on' : ''} disabled={busy} onClick={() => setMethod(k)}>{l}</button>)}</div>
        {method === 'card' ? <>
          <input inputMode="numeric" placeholder="Card number" value={card.num} onChange={e => setCard({ ...card, num: e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim() })} />
          <div className="two"><input placeholder="MM/YY" value={card.exp} onChange={e => setCard({ ...card, exp: e.target.value.slice(0, 5) })} /><input inputMode="numeric" placeholder="CVC" value={card.cvc} onChange={e => setCard({ ...card, cvc: e.target.value.replace(/\D/g, '').slice(0, 4) })} /></div>
          <div className="muted small">Demo checkout, no real charge. Try 4242 4242 4242 4242.</div>
          <button className="btn" onClick={pay} disabled={busy}>{busy ? 'Processing…' : `Pay ${money(total)}`}</button>
        </> : <>
          <div className="chips">{Object.keys(CRYPTO).map(c => <button key={c} className={coin === c ? 'on' : ''} disabled={busy} onClick={() => setCoin(c)}>{c}</button>)}</div>
          <div className="row line-item"><span className="muted">Amount to send</span><b>{amt} {coin}</b></div>
          <div className="row line-item"><span className="muted">Network</span><span>{CRYPTO[coin].net}</span></div>
          <div className="muted small">Send to this address</div>
          <div className="addr">{CRYPTO[coin].addr}</div>
          <button className="btn ghost" onClick={() => navigator.clipboard && navigator.clipboard.writeText(CRYPTO[coin].addr)}>Copy address</button>
          <div className="muted small">Demo only: fixed example rates, and the address is not real. No funds move.</div>
          <button className="btn" onClick={payCrypto} disabled={busy}>{phase === 1 ? 'Waiting for payment…' : phase === 2 ? 'Confirming on network…' : 'I have sent the payment'}</button>
        </>}
        <button className="link" disabled={busy} onClick={() => setStep(0)}>Back</button>
      </>}
      {msg && <div className={good ? 'ok' : 'err'}>{msg}</div>}
    </div>
    <div className="card"><h3>History</h3>
      {txs.length === 0 && <div className="muted">No activity yet.</div>}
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

function Settings({ user, onLogout, theme, setTheme, size, setSize, onTour }) {
  return (<>
    <div className="card"><h3>Account</h3><div>{user.name}</div><div className="muted">{user.email}</div><div className="muted small">Member since {user.created}</div>
      {user.address && <div className="muted small">{user.address} · {user.tenure} · Acct {user.utility}</div>}
      <div className="muted small">Status: {user.status === 'pending' ? 'Verification pending' : 'Verified'}</div></div>
    <div className="card"><h3>Appearance</h3>
      <div className="seg">{['system', 'light', 'dark'].map(t => <button key={t} className={theme === t ? 'on' : ''} onClick={() => setTheme(t)}>{t}</button>)}</div>
    </div>
    <div className="card"><h3>Display</h3>
      <div className="seg">{['normal', 'large'].map(t => <button key={t} className={size === t ? 'on' : ''} onClick={() => setSize(t)}>{t === 'large' ? 'Large text' : 'Standard'}</button>)}</div>
      <button className="btn ghost" onClick={onTour}>Replay app tour</button></div>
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
  const [size, setSize] = useState(() => localStorage.getItem('bcs_size') || 'normal');
  useEffect(() => { document.documentElement.dataset.size = size; localStorage.setItem('bcs_size', size); }, [size]);
  useEffect(() => { api.getSession().then(setUser); }, []);
  const [unread, setUnread] = useState(0), [replay, setReplay] = useState(false);
  useEffect(() => { if (user) api.getAlerts(user.id).then(a => setUnread(a.filter(x => !x.read).length)); }, [user, tab]);
  const logout = async () => { await api.logout(); setUser(null); setTab('dash'); };
  const finishTour = async () => { setReplay(false); setUser(await api.updateProfile(user.id, { tourDone: true })); };
  if (user === undefined) return <div className="auth"><div className="logo"><Icon n="sun" s={44} /></div></div>;
  if (!user) return <Auth onAuth={setUser} />;
  if (user.role === 'admin') return <Admin onLogout={logout} />;
  return (
    <div className="shell">
      <header>
        <span className="hd-logo"><Icon n="sun" s={20} /></span>
        <span className="hd-title"><small>Bermuda</small><b>Community Solar</b></span>
        <button className="avatar" aria-label="Open account menu" onClick={() => setTab('more')}>{user.name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}</button>
      </header>
      <main>
        {user.status === 'pending' && <Verify user={user} setUser={setUser} />}
        {tab === 'dash' && <Dashboard user={user} sim={sim} setSim={setSim} />}
        {tab === 'tokens' && <Tokens user={user} setUser={setUser} />}
        {tab === 'rewards' && <Rewards user={user} />}
        {tab === 'alerts' && <Alerts user={user} onRead={() => setUnread(0)} />}
        {tab === 'more' && <More user={user} setUser={setUser} settings={<Settings user={user} onLogout={logout} theme={theme} setTheme={setTheme} size={size} setSize={setSize} onTour={() => setReplay(true)} />} />}
      <p className="foot">Demo build · simulated data · not a live offering</p>
      </main>
      {(replay || !user.tourDone) && <Tour onDone={finishTour} />}
      <nav>{TABS.map(([k, i, l]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><Icon n={i} />{l}{k === 'alerts' && unread > 0 && <em>{unread}</em>}</button>)}</nav>
    </div>
  );
}
