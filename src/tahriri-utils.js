/* Fungsi murni simulasi tahriri (src/pages/tahriri-sim.jsx). */
const shuffle = (a) => { const o = [...a]; for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };

// Soal yang belum pernah dikerjakan / nilai terbaiknya paling rendah diutamakan, lalu urutannya diacak.
export const pickQuestions = (essays, attempts, n) => {
  const best = (i) => (attempts || []).filter(a => a.index === i).reduce((m, a) => Math.max(m, a.skor), -1);
  const order = essays.map((_, i) => i).sort((a, b) => (best(a) - best(b)) || (Math.random() - 0.5));
  return shuffle(order.slice(0, Math.min(n, essays.length)));
};

// Jalankan tugas dengan paling banyak `limit` sekaligus; hasil berurutan seperti masukannya.
export const runLimited = async (items, limit, fn) => {
  const out = new Array(items.length);
  let next = 0;
  const worker = async () => { while (next < items.length) { const i = next++; out[i] = await fn(items[i], i); } };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return out;
};

