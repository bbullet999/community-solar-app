// DATA LAYER. Every function is async and returns plain data, exactly like a real
// backend call would. To add a database later, replace the body of each function
// with a fetch() to your server (or Supabase/Firebase). Screens won't need changes.
// WARNING: passwords are stored in plain text here for demo only. Never do this for real.
const K = 'bcs_db_v1';
const seed = () => ({
  users: [{ id: 'u1', name: 'Alex Morgan', email: 'demo@bermudasolar.bm', password: 'solar123', tokens: 25, created: '2026-01-15' }],
  txs: [{ id: 1, uid: 'u1', date: '2026-01-15', qty: 25, amt: 2500 }],
  session: null,
});
const read = () => { try { const d = JSON.parse(localStorage.getItem(K)); if (d) return d; } catch {} return seed(); };
const write = d => localStorage.setItem(K, JSON.stringify(d));
const wait = (ms = 250) => new Promise(r => setTimeout(r, ms));
const pub = ({ password, ...u }) => u;

export async function getSession() { await wait(50); const d = read(); const u = d.users.find(x => x.id === d.session); return u ? pub(u) : null; }
export async function login(email, password) {
  await wait(); const d = read();
  const u = d.users.find(x => x.email === email.trim().toLowerCase() && x.password === password);
  if (!u) throw new Error('Incorrect email or password.');
  d.session = u.id; write(d); return pub(u);
}
export async function signup({ name, email, password }) {
  await wait(); const d = read(); email = email.trim().toLowerCase();
  if (!name.trim() || !email.includes('@')) throw new Error('Enter your name and a valid email.');
  if (password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (d.users.some(x => x.email === email)) throw new Error('That email is already registered.');
  const u = { id: 'u' + Date.now(), name: name.trim(), email, password, tokens: 0, created: new Date().toISOString().slice(0, 10) };
  d.users.push(u); d.session = u.id; write(d); return pub(u);
}
export async function logout() { const d = read(); d.session = null; write(d); }
export async function getTransactions(uid) { await wait(100); return read().txs.filter(t => t.uid === uid).reverse(); }
export async function buyTokens(uid, qty, price) {
  await wait(400); const d = read(); const u = d.users.find(x => x.id === uid);
  if (!(qty > 0)) throw new Error('Choose at least 1 token.');
  u.tokens += qty; d.txs.push({ id: Date.now(), uid, date: new Date().toISOString().slice(0, 10), qty, amt: qty * price });
  write(d); return pub(u);
}
export async function resetDemo() { localStorage.removeItem(K); }
