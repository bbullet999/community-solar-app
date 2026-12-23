// All demo numbers live here. Change freely.
export const FACILITY = { name: 'Pembroke Community Solar', kw: 500, tokens: 10000, price: 100 };
export const RATE = 0.12;            // $ bill credit per kWh of your share
export const DIVIDEND_PER_TOKEN = 2.5; // $ estimated annual cash dividend per token
export const MONTHLY = [['Jul', 1.05], ['Aug', 1.0], ['Sep', 0.9], ['Oct', 0.75], ['Nov', 0.6], ['Dec', 0.55]]; // seasonal factor
const AVG_DAY_KWH_PER_TOKEN = 0.32;  // used for history only

// Bermuda local hour (0-24) using the Atlantic/Bermuda timezone
export function bdaHour(d = new Date()) {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Atlantic/Bermuda', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d);
  const g = t => +p.find(x => x.type === t).value;
  return (g('hour') % 24) + g('minute') / 60;
}
// Facility output in kW at a given hour: bell curve, sunrise 6:30, sunset 19:30
export const curve = h => { const x = (h - 6.5) / 13; return x <= 0 || x >= 1 ? 0 : Math.pow(Math.sin(Math.PI * x), 1.3) * FACILITY.kw * 0.85; };
// Live output = curve + slow "cloud" wobble
export const liveKw = h => curve(h) * (1 + 0.04 * Math.sin(Date.now() / 7000));
export const kwhSoFar = h => { let s = 0; for (let t = 0; t < h; t += 0.25) s += curve(t) * 0.25; return s; };
export const monthlyCredits = tokens => MONTHLY.map(([m, f]) => [m, tokens * AVG_DAY_KWH_PER_TOKEN * 30 * f * RATE]);

// ---- Facility info and environmental numbers (edit freely) ----
export const CO2_KG = 0.75; // kg CO2 avoided per kWh (assumed)
export const FACILITY_INFO = [
  ['Location', 'Pembroke Parish (demo)'], ['Capacity', '500 kW'], ['Panels', '1,250 × 400 W'],
  ['Tokens issued', '10,000'], ['Token price', '$100'], ['Commissioned', '15 Jan 2026'],
  ['Meter readings', 'Every 15 minutes'], ['Operator', 'Dept. of Energy pilot'],
];
export const lifetimeKwh = h => Math.max(0, Math.floor((Date.now() - Date.parse('2026-01-15')) / 864e5)) * 3000 + kwhSoFar(h);

// ---- Simulated history ----
const rnd = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
const SEAS = [.55, .65, .8, .95, 1.05, 1.1, 1.1, 1.05, .9, .75, .6, .5];
export const dayKwh = ago => { const d = new Date(Date.now() - ago * 864e5); return Math.round(3600 * SEAS[d.getMonth()] * (0.7 + 0.3 * rnd(Math.floor(d / 864e5)))); };
export const monthKwh = m => Math.round(3600 * SEAS[m] * 30 * 0.85);

// ---- Demo crypto checkout (fixed example rates; addresses are deliberately invalid so no real funds can be sent) ----
export const CRYPTO = {
  USDC: { rate: 1, dp: 2, net: 'Ethereum (ERC-20)', addr: '0xDEMO7a3F9c21b8E40d5a6C1e92Bf0d84A7c3E5b1' },
  ETH: { rate: 3500, dp: 5, net: 'Ethereum', addr: '0xDEMO4c8B20e91aF7d3562b0A9e1cD84f7B63a2E0' },
  BTC: { rate: 100000, dp: 6, net: 'Bitcoin', addr: 'bc1qdemo7a3f9c21b8e40d5a6c1e92bf0d84a7c3e5b' },
};
