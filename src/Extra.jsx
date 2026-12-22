import { useState } from 'react';
import * as api from './api';
import Icon from './Icon';
import { FACILITY, RATE, dayKwh, monthKwh, monthlyCredits } from './solar';
const money = n => '$' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function Verify({ user, setUser }) {
  return (
    <div className="card warn"><b>Verification pending</b>
      <div className="muted">We are checking your address and utility account. Buying and transfers unlock once approved.</div>
      <button className="btn ghost" onClick={async () => setUser(await api.verifyResident(user.id))}>Simulate approval (demo)</button>
    </div>
  );
}

const STEPS = [
  ['sun', 'Live production', 'Watch the facility generate power on Home, and see your share earn bill credits.'],
  ['layers', 'Your tokens', 'Buy tokens and send them to other residents from the Tokens tab.'],
  ['award', 'Rewards', 'Track credits, dividends and green points, and read monthly statements under More.'],
  ['bell', 'Stay informed', 'Alerts keep you updated. More has history, bill estimates, help and your account.'],
];
export function Tour({ onDone }) {
  const [i, setI] = useState(0), [ic, t, d] = STEPS[i], last = i === STEPS.length - 1;
  return (
    <div className="modal"><div className="sheet">
      <div className="mi big-i"><Icon n={ic} s={28} /></div><h3>{t}</h3><p className="muted">{d}</p>
      <div className="dots">{STEPS.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
      <div className="row"><button className="link" onClick={onDone}>Skip</button><button className="btn" onClick={() => last ? onDone() : setI(i + 1)}>{last ? 'Get started' : 'Next'}</button></div>
    </div></div>
  );
}

const DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
function series(range) {
  if (range === 'year') { const n = new Date().getMonth(); return Array.from({ length: 12 }, (_, i) => { const m = (n - 11 + i + 12) % 12; return { l: 'JFMAMJJASOND'[m], n: 'Month', v: monthKwh(m) }; }); }
  const len = range === 'week' ? 7 : 30;
  return Array.from({ length: len }, (_, i) => { const ago = len - 1 - i, d = new Date(Date.now() - ago * 864e5); return { l: range === 'week' ? DAYS[d.getDay()] : (i % 5 === 0 ? String(d.getDate()) : ''), n: d.toDateString().slice(0, 10), v: dayKwh(ago) }; });
}
export function History({ user }) {
  const [range, setRange] = useState('week'), data = series(range), share = user.tokens / FACILITY.tokens;
  const total = data.reduce((a, x) => a + x.v, 0), best = data.reduce((a, x) => x.v > a.v ? x : a, data[0]);
  const W = 320, H = 110, m = Math.max(...data.map(x => x.v)), bw = W / data.length;
  return (<>
    <div className="seg">{['week', 'month', 'year'].map(t => <button key={t} className={range === t ? 'on' : ''} onClick={() => setRange(t)}>{t}</button>)}</div>
    <div className="card"><div className="muted">Facility output (kWh {range === 'year' ? 'per month' : 'per day'})</div>
      <svg viewBox={`0 0 ${W} ${H + 16}`} className="chart" role="img" aria-label="Production history">
        {data.map((x, i) => <g key={i}><rect x={i * bw + bw * .15} y={H - (x.v / m) * H} width={bw * .7} height={(x.v / m) * H} rx="2" className="bar-r" />{x.l && <text x={i * bw + bw / 2} y={H + 12} textAnchor="middle" className="tick">{x.l}</text>}</g>)}
      </svg></div>
    <div className="grid">
      <div className="card"><div className="muted">Facility total</div><b>{Math.round(total / 1000).toLocaleString()} MWh</b></div>
      <div className="card"><div className="muted">Your share</div><b>{(total * share).toFixed(0)} kWh</b></div>
      <div className="card"><div className="muted">Average</div><b>{Math.round(total / data.length).toLocaleString()} kWh</b></div>
      <div className="card"><div className="muted">Best {range === 'year' ? 'month' : 'day'}</div><b>{best.v.toLocaleString()} kWh</b></div>
    </div>
    <p className="muted small">Simulated data. Your credit for this period: {money(total * share * RATE)}.</p>
  </>);
}

export function Bill({ user }) {
  const [bill, setBill] = useState(220), b = Number(bill) || 0;
  const avg = monthlyCredits(user.tokens).reduce((a, [, v]) => a + v, 0) / 6, cr = Math.min(avg, b);
  const R = ([a, v, bold]) => <div className="row line-item" key={a}><span className="muted">{a}</span>{bold ? <b>{v}</b> : <span>{v}</span>}</div>;
  return (
    <div className="card"><div className="muted">Your typical monthly electricity bill ($)</div>
      <input type="number" min="0" value={bill} onChange={e => setBill(e.target.value)} />
      {[['Current bill', money(b)], ['Average solar credit', '−' + money(cr)], ['Estimated new bill', money(b - cr), 1], ['Estimated savings', (b ? (cr / b) * 100 : 0).toFixed(1) + '%', 1], ['Per year', money(cr * 12), 1]].map(R)}
      {user.tokens === 0 && <div className="muted small">Buy tokens to see real savings.</div>}
    </div>
  );
}

const LEGAL = {
  terms: ['Terms of Use', ['Bermuda Community Solar lets eligible residents hold digital tokens that represent a share of a community solar facility.', 'You must be a verified Bermuda resident with a valid utility account. You are responsible for keeping your login details private.', 'Credits and dividends depend on facility output and program rules, and may change. Tokens may be transferred only to other verified residents.']],
  privacy: ['Privacy Policy', ['We collect your name, email, address, utility account number and token activity to run the program and verify eligibility.', 'We use this information only for the program, billing credits and support. We do not sell personal data.', 'You can ask to view, correct or delete your information through Help and support.']],
  risk: ['Risk Disclosures', ['Energy output varies with weather, equipment and maintenance, so credits and dividends are not guaranteed.', 'Tokens are program records, not bank deposits or insured investments. Their value is tied to the facility and program rules.', 'Read all program documents before buying tokens.']],
};
export function Legal() {
  const [k, setK] = useState('terms'), [t, ps] = LEGAL[k];
  return (<>
    <div className="seg">{[['terms', 'Terms'], ['privacy', 'Privacy'], ['risk', 'Risks']].map(([a, l]) => <button key={a} className={k === a ? 'on' : ''} onClick={() => setK(a)}>{l}</button>)}</div>
    <div className="card"><h3>{t}</h3>{ps.map((x, i) => <p key={i} className="para">{x}</p>)}</div>
    <p className="muted small">Draft placeholder text for the demo, not legal advice. Have counsel review before any real launch.</p>
  </>);
}
