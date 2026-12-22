// DATA LAYER. Every function is async and returns plain data, like a real backend call.
// To add a database later, replace each function body with a fetch() to your server
// (or Supabase/Firebase) and keep the same return values. Screens won't need changes.
// WARNING: passwords are plain text here for demo only. Never do this for real.
const K = 'bcs_db_v2';
const day = () => new Date().toISOString().slice(0, 10);
const P = { production: true, payouts: true, maintenance: true };
const seed = () => ({
  users: [
    { id: 'u1', name: 'Alex Morgan', email: 'demo@bermudasolar.bm', password: 'solar123', tokens: 25, created: '2026-01-15', prefs: P, twofa: false },
    { id: 'u2', name: 'Jamie Smith', email: 'jamie@bermudasolar.bm', password: 'solar123', tokens: 40, created: '2026-02-03', prefs: P, twofa: false },
    { id: 'u3', name: 'Priya Patel', email: 'priya@bermudasolar.bm', password: 'solar123', tokens: 10, created: '2026-03-20', prefs: P, twofa: false },
  ],
  txs: [{ id: 1, uid: 'u1', date: '2026-01-15', label: 'Bought 25 tokens', right: '$2,500.00' }],
  alerts: [
    { id: 1, uid: 'u1', date: '2026-12-15', type: 'payout', title: 'November bill credit applied', body: 'Your solar credit was applied to your electricity bill.', read: false },
    { id: 2, uid: 'u1', date: '2026-12-10', type: 'maintenance', title: 'Panel cleaning scheduled', body: 'Routine cleaning on 28 Dec may briefly lower output.', read: false },
    { id: 3, uid: 'u1', date: '2026-12-01', type: 'production', title: 'November production record', body: 'The facility had its best November day yet.', read: true },
  ],
  session: null,
});
const read = () => { try { const d = JSON.parse(localStorage.getItem(K)); if (d) return d; } catch {} return seed(); };
const write = d => localStorage.setItem(K, JSON.stringify(d));
const wait = (ms = 250) => new Promise(r => setTimeout(r, ms));
const pub = ({ password, ...u }) => u;
const note = (d, uid, type, title, body) => d.alerts.push({ id: Date.now() + Math.random(), uid, date: day(), type, title, body, read: false });
const find = (d, id) => d.users.find(x => x.id === id);

export async function getSession() { await wait(50); const d = read(); if (d.session === 'admin') return ADMIN; const u = find(d, d.session); return u ? pub(u) : null; }
export async function login(email, password) {
  await wait(); const d = read();
  if (email.trim().toLowerCase() === ADMIN.email && password === 'admin123') { d.session = 'admin'; write(d); return ADMIN; }
  const u = d.users.find(x => x.email === email.trim().toLowerCase() && x.password === password);
  if (!u) throw new Error('Incorrect email or password.');
  d.session = u.id; write(d); return pub(u);
}
export async function signup({ name, email, password, address = '', utility = '', tenure = 'Own', agree }) {
  await wait(); const d = read(); email = email.trim().toLowerCase();
  if (!name.trim() || !email.includes('@')) throw new Error('Enter your name and a valid email.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (!address.trim() || !utility.trim()) throw new Error('Enter your address and utility account number.');
  if (!agree) throw new Error('Please accept the Terms, Privacy Policy and Risk Disclosures.');
  if (d.users.some(x => x.email === email)) throw new Error('That email is already registered.');
  const u = { id: 'u' + Date.now(), name: name.trim(), email, password, tokens: 0, created: day(), prefs: P, twofa: false, address: address.trim(), utility: utility.trim(), tenure, status: 'pending', terms: day() };
  d.users.push(u); d.session = u.id; note(d, u.id, 'system', 'Welcome to Bermuda Community Solar', 'We are verifying your address and utility account. You can buy tokens once approved.');
  write(d); return pub(u);
}
export async function logout() { const d = read(); d.session = null; write(d); }
export async function getTransactions(uid) { await wait(100); return read().txs.filter(t => t.uid === uid).reverse(); }
export async function buyTokens(uid, qty, price, last4 = '') {
  await wait(400); const d = read(); const u = find(d, uid);
  if (u.status === 'pending') throw new Error('Your account is awaiting verification.');
  if (!(qty > 0)) throw new Error('Choose at least 1 token.');
  u.tokens += qty;
  d.txs.push({ id: Date.now(), uid, date: day(), label: `Bought ${qty} token${qty > 1 ? 's' : ''}${last4 ? ' · card ••' + last4 : ''}`, right: '$' + (qty * price).toFixed(2) });
  note(d, uid, 'tokens', 'Purchase complete', `You now own ${u.tokens} tokens.`);
  write(d); return pub(u);
}
export async function listResidents(uid) { await wait(80); return read().users.filter(u => u.id !== uid).map(({ id, name, email }) => ({ id, name, email })); }
export async function transferTokens(uid, toEmail, qty) {
  await wait(400); const d = read(), from = find(d, uid), to = d.users.find(x => x.email === toEmail.trim().toLowerCase());
  if (from.status === 'pending') throw new Error('Your account is awaiting verification.');
  if (!to) throw new Error('No resident found with that email.');
  if (to.id === uid) throw new Error('You cannot send tokens to yourself.');
  if (!Number.isInteger(qty) || qty < 1) throw new Error('Enter a whole number of tokens.');
  if (qty > from.tokens) throw new Error('You do not have enough tokens.');
  from.tokens -= qty; to.tokens += qty;
  d.txs.push({ id: Date.now(), uid, date: day(), label: `Sent ${qty} to ${to.name}`, right: `−${qty} tokens` });
  d.txs.push({ id: Date.now() + 1, uid: to.id, date: day(), label: `Received ${qty} from ${from.name}`, right: `+${qty} tokens` });
  note(d, uid, 'tokens', 'Transfer sent', `${qty} token(s) sent to ${to.name}.`);
  note(d, to.id, 'tokens', 'Tokens received', `${from.name} sent you ${qty} token(s).`);
  write(d); return pub(from);
}
export async function getAlerts(uid) { await wait(80); return read().alerts.filter(a => a.uid === uid).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id); }
export async function markAlertsRead(uid) { const d = read(); d.alerts.forEach(a => { if (a.uid === uid) a.read = true; }); write(d); }
export async function updateProfile(uid, patch) {
  await wait(150); const d = read(), u = find(d, uid);
  if ('name' in patch && !patch.name.trim()) throw new Error('Name cannot be empty.');
  Object.assign(u, patch); write(d); return pub(u);
}
export async function changePassword(uid, oldP, newP) {
  await wait(250); const d = read(), u = find(d, uid);
  if (u.password !== oldP) throw new Error('Current password is incorrect.');
  if (newP.length < 6) throw new Error('New password must be at least 6 characters.');
  u.password = newP; write(d);
}
export async function resetDemo() { localStorage.removeItem(K); }

export async function submitTicket(uid, subject, message) {
  await wait(300); const d = read();
  if (!subject.trim() || !message.trim()) throw new Error('Enter a subject and a message.');
  d.tickets = d.tickets || [];
  const t = { id: Date.now(), uid, date: day(), ref: 'SUP-' + (1001 + d.tickets.length), subject: subject.trim(), message: message.trim(), status: 'Open' };
  d.tickets.push(t); note(d, uid, 'system', 'Support request received', `Reference ${t.ref}. We will reply by email.`);
  write(d); return t;
}
export async function getTickets(uid) { await wait(80); return (read().tickets || []).filter(t => t.uid === uid).reverse(); }

// ---- Admin and verification (demo) ----
const ADMIN = { id: 'admin', role: 'admin', name: 'DoE Administrator', email: 'admin@energy.bm' };
export async function adminData() {
  await wait(150); const d = read();
  return { residents: d.users.map(pub), tickets: (d.tickets || []).slice().reverse().map(t => ({ ...t, name: (find(d, t.uid) || {}).name || '-' })) };
}
export async function verifyResident(id) {
  await wait(200); const d = read(), u = find(d, id); u.status = 'verified';
  note(d, id, 'system', 'Account verified', 'You can now buy and transfer tokens.'); write(d); return pub(u);
}
export async function resolveTicket(id) {
  await wait(150); const d = read(), t = (d.tickets || []).find(x => x.id === id);
  if (t) { t.status = 'Resolved'; note(d, t.uid, 'system', 'Support request resolved', `Reference ${t.ref} has been resolved.`); } write(d);
}
