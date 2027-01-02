/* Talqeeh — pencatat corong konversi (lihat migrations/funnel_events.sql & analitik admin).
   ID pengunjung acak disimpan di browser (bukan data pribadi). Tiap event dikirim paling banyak sekali per hari
   per pengunjung, dan kegagalan apa pun diabaikan: pencatatan tidak boleh mengganggu pengguna. */

import './fetch-later.js';
import { rapiAsal, tebakAsal } from './asal.js';

const VISITOR_KEY = 'talqeeh_vid';
const SENT_KEY = 'talqeeh_funnel_sent';

const visitorId = () => {
  try {
    let id = localStorage.getItem(VISITOR_KEY);
    if (!id || !/^[a-z0-9]{12,40}$/.test(id)) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('') + Date.now().toString(36);
      localStorage.setItem(VISITOR_KEY, id);
    }
    return id;
  } catch { return null; }
};

const rapikan = (detail) => String(detail || '').toLowerCase().replace(/[^a-z_]/g, '').slice(0, 30);

// true hanya untuk yang pertama hari ini.
const sekaliSehari = (k) => {
  const today = new Date().toISOString().slice(0, 10);
  let sent = {};
  try { sent = JSON.parse(localStorage.getItem(SENT_KEY) || '{}'); } catch {}
  if (sent.day !== today) sent = { day: today, keys: [] };
  if (sent.keys.includes(k)) return false;
  sent.keys.push(k);
  localStorage.setItem(SENT_KEY, JSON.stringify(sent));
  return true;
};

// event: visit | view_gabung | view_join | view_ai_partner | paywall | click_pay. detail: huruf kecil & garis bawah.
const logFunnel = (event, detail = '') => {
  try {
    const vid = visitorId();
    if (!vid) return;
    const d = event === 'mitra' ? String(detail) : event.startsWith('asal') ? rapiAsal(detail) : rapikan(detail);   // mitra: kode link, sudah diperiksa captureAffiliateRef
    if (!sekaliSehari(`${event}:${d}`)) return;
    const send = window.authFetch || ((url, opts) => fetch(url, { ...opts, headers: { 'Content-Type': 'application/json' } }));
    Promise.resolve(send('/api/login?action=track', { method: 'POST', keepalive: true, body: JSON.stringify({ event, detail: d, visitor: vid }) }))
      .catch(() => {});
  } catch {}
};

/* Langkah di dalam game (tahapGame di src/seribu-menara.js) datang beruntun. Dikumpulkan dulu lalu dikirim sekaligus, paling
   cepat 20 detik setelah langkah terakhir atau saat halamannya ditinggal: batas server dihitung per IP, dan satu asrama
   sering memakai satu WiFi. Tanpa akun: yang dicatat hanya ID pengunjung acak. */
const JEDA_KIRIM = 20000;
let antre = [], nanti = null, batal = null;
const logFunnelNanti = (details) => {
  try {
    const vid = visitorId();
    if (!vid) return;
    const baru = [].concat(details || []).map(rapikan).filter(d => d && sekaliSehari(`visit:${d}`));
    if (!baru.length) return;
    if (nanti?.activated) antre = []; else batal?.abort();
    antre.push(...baru);
    nanti = null;
    batal = new AbortController();
    nanti = fetchLater('/api/login?action=track', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: batal.signal, activateAfter: JEDA_KIRIM,
      body: JSON.stringify({ event: 'visit', details: antre, visitor: vid }),
    });
  } catch {}
};

/* Asal pengunjung (src/asal.js). Kodenya disimpan 30 hari di browser karena orang biasanya baru masuk atau membayar belakangan.
   Link ber-?dari= selalu menggantikan yang lama; tebakan dari situs sebelumnya hanya dipakai kalau belum ada simpanan.
   Kodenya lalu dihapus dari alamat, supaya tidak ikut terbawa saat alamatnya dibagikan lagi. */
const ASAL_KEY = 'talqeeh_asal', ASAL_MS = 30 * 86400e3;
const bacaAsal = () => { try { const a = JSON.parse(localStorage.getItem(ASAL_KEY) || 'null'); return a?.kode && Date.now() - (a.at || 0) < ASAL_MS ? a : null; } catch { return null; } };
const catatAsal = () => {
  try {
    const q = new URLSearchParams(window.location.search), link = rapiAsal(q.get('dari'));
    let rujukan = document.referrer;
    try { rujukan = sessionStorage.getItem('talqeeh_rujukan') || rujukan; sessionStorage.removeItem('talqeeh_rujukan'); } catch {}
    const kode = link || tebakAsal({ rujukan, ua: navigator.userAgent });
    if (q.has('dari')) {
      q.delete('dari');
      const sisa = q.toString();
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${sisa ? `?${sisa}` : ''}${window.location.hash}`);
    }
    if (!kode) return;
    if (link || !bacaAsal()) localStorage.setItem(ASAL_KEY, JSON.stringify({ kode, at: Date.now() }));
    logFunnel('asal', kode);
  } catch {}
};
// Sesudah masuk: akunnya dikaitkan ke kode itu, sekali per kedatangan.
const catatAsalAkun = () => {
  const a = bacaAsal();
  if (!a || a.akun) return;
  logFunnel('asal_akun', a.kode);
  try { localStorage.setItem(ASAL_KEY, JSON.stringify({ ...a, akun: true })); } catch {}
};

Object.assign(window, { logFunnel, logFunnelNanti, catatAsal, catatAsalAkun });
