/* Talqeeh — pengatur pop-up otomatis: paling banyak SATU pop-up yang muncul sendiri per kunjungan (per tab).
   Dulu akun baru bisa disambut 4–5 pop-up berderet (tutorial, pengumuman token, kabar token, kupon IG, komunitas WA)
   sehingga mudah kesal dan menutup semuanya. Sekarang tiap pop-up "mengajukan diri" dengan prioritas; setelah jeda
   singkat (SETTLE_MS) yang prioritasnya paling tinggi yang muncul, sisanya menunggu kunjungan berikutnya
   (logika "sudah pernah tampil" milik masing-masing pop-up tetap berlaku).
   Prioritas disusun dari yang paling dekat ke pembelian. Pop-up yang dibuka karena aksi pengguna (login, upgrade,
   tagihan) tidak lewat pengatur ini. */
import { useEffect, useState } from 'react';

export const POPUP_PRIORITY = {
  mitra: 100,          // undangan harga khusus dari tautan mitra (pengunjung datang karena tautan itu)
  unpaid: 95,          // tagihan yang belum selesai dibayar (components/unpaid-notice.jsx), sekali per tagihan
  h3: 97,              // Harga Spesial H-3 untuk semua akun (components/h3-offer.jsx), sekali tiap hari promo
  posterImtihan: 96,   // poster semangat imtihan + token coba Muraja'ah (components/poster-imtihan.jsx), sekali per akun
  pialaGrup: 94,       // grup WhatsApp untuk akun yang terdaftar di Piala Talqeeh (piala-grup.jsx), sekali per link
  offer: 90,           // harga khusus yang sedang berjalan (hitung mundur): paling dekat ke bayar
  flash: 92,           // promo kilat 15 menit untuk akun gratis yang belum pernah mendapatkannya (api/_lib/offer.js FLASH_OFFER)
  tokenNudge: 85,      // token hampir/sudah habis → ambil paket (akun gratis) / isi ulang (pembeli)
  tokenNews: 80,       // token baru masuk (token gratis akun baru → langsung coba AI; isi ulang; bonus)
  coupon: 70,          // kupon follow Instagram → harga khusus
  rating: 65,          // rating kepuasan dan aspirasi (components/rating-prompt.jsx), sekali per akun
  testimonial: 60,     // testimoni peserta workshop (+token), terbatas waktu
  buyerInvite: 55,     // pembeli diajak membagikan link-nya (components/buyer-invite.jsx), sekali per akun
  tokenAnnounce: 50,   // pengumuman model token untuk member lama
  community: 30,       // gabung komunitas WA (+token)
};

const SESSION_KEY = 'talqeeh_auto_popup';
const SETTLE_MS = 1500;

const readSession = () => { try { return sessionStorage.getItem(SESSION_KEY) || null; } catch { return null; } };
const writeSession = (id) => { try { sessionStorage.setItem(SESSION_KEY, id); } catch {} };

// granted: pop-up yang mendapat giliran di kunjungan ini (bertahan saat pindah halaman / muat ulang di tab yang sama).
const state = { granted: readSession(), candidates: new Map(), timer: null, subs: new Set() };
const notify = () => state.subs.forEach(fn => fn());

const decide = () => {
  state.timer = null;
  if (state.granted) return;
  let best = null;
  for (const [id, p] of state.candidates) if (!best || p > best.p) best = { id, p };
  if (best) { state.granted = best.id; writeSession(best.id); notify(); }
};

export const requestPopup = (id, priority) => {
  state.candidates.set(id, priority);
  if (!state.granted && !state.timer) state.timer = setTimeout(decide, SETTLE_MS);
};
export const withdrawPopup = (id) => { state.candidates.delete(id); };
// Pop-up yang muncul karena konteks yang jelas (mis. datang dari tautan mitra) langsung mengambil giliran.
export const claimPopup = (id) => {
  if (state.granted && state.granted !== id) return false;
  state.granted = id; writeSession(id); notify();
  return true;
};
export const popupGranted = () => state.granted;

/* wants: pop-up ini memenuhi syaratnya sendiri dan ingin tampil. Mengembalikan true bila gilirannya. */
export const usePopupTurn = (id, wants, priority = POPUP_PRIORITY[id] ?? 0) => {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force(x => x + 1);
    state.subs.add(fn);
    return () => { state.subs.delete(fn); };
  }, []);
  useEffect(() => {
    if (wants) requestPopup(id, priority); else withdrawPopup(id);
    return () => withdrawPopup(id);
  }, [wants]);
  return !!wants && state.granted === id;
};

// Untuk tes: kembalikan ke keadaan awal.
export const _resetPopupGate = () => {
  clearTimeout(state.timer);
  Object.assign(state, { granted: null, candidates: new Map(), timer: null });
  try { sessionStorage.removeItem(SESSION_KEY); } catch {}
};
