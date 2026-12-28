/* Memutar musik latar Talqeeh Boardgame (gubahannya di monopoli-musik.js). Lagunya disusun di Web Worker saat pertama
   dibutuhkan; pergantian lagu, misalnya masuk Musim Imtihan, disilang pelan. Berhenti sendiri saat halaman tidak terlihat. */
import { LAJU } from './monopoli-musik.js';

const KERAS = 0.22, REDUP = 0.4;
let ac = null, utama = null, kini = null, mau = null, pekerja = null;   // kini: { kunci, sumber, gain } yang berbunyi; mau: kunci yang diminta

const susunkan = (id, musim) => new Promise((ya, tidak) => {
  try {
    pekerja ||= new Worker(new URL('./monopoli-musik-pekerja.js', import.meta.url), { type: 'module' });
    const beres = () => { pekerja?.removeEventListener('message', on); pekerja?.removeEventListener('error', gagal); };
    const on = ({ data }) => { if (data.id === id && data.musim === musim) { beres(); ya(data); } };
    const gagal = (e) => { beres(); pekerja?.terminate(); pekerja = null; tidak(e); };
    pekerja.addEventListener('message', on); pekerja.addEventListener('error', gagal); pekerja.postMessage({ id, musim });
  } catch (e) { tidak(e); }
});

// Peramban baru mengizinkan suara sesudah ada ketukan, dan menghentikannya kalau halamannya ditinggal.
const bangun = () => { if (ac && mau && !document.hidden && ac.state !== 'running') ac.resume().catch(() => {}); };
const lihat = () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else bangun(); };
const siapkan = () => {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    utama = ac.createGain(); utama.gain.value = KERAS; utama.connect(ac.destination);
    document.addEventListener('visibilitychange', lihat); for (const x of ['pointerdown', 'touchend', 'click', 'keydown']) document.addEventListener(x, bangun, true);   // iPhone baru mengizinkan di touchend atau click
  }
  bangun();
};
const lepas = (x, detik) => {
  if (!x) return;
  const t = ac.currentTime; x.gain.gain.cancelScheduledValues(t); x.gain.gain.setValueAtTime(x.gain.gain.value, t); x.gain.gain.linearRampToValueAtTime(0, t + detik);
  x.sumber.onended = () => { x.sumber.disconnect(); x.gain.disconnect(); }; x.sumber.stop(t + detik + 0.05);
};

// Dipanggil dari ketukan yang membuka lobi, supaya lagunya boleh berbunyi begitu selesai disusun.
export const bukaMusik = () => { try { siapkan(); ac.resume().catch(() => {}); } catch {} };
export const putarMusik = async (id, musim = false) => {
  const kunci = `${id}/${musim}`; if (mau === kunci) return; mau = kunci;
  try {
    siapkan(); if (kini?.kunci === kunci) return;
    const { kiri, kanan } = await susunkan(id, musim);
    if (mau !== kunci || kini?.kunci === kunci) return;   // sudah dimatikan atau berganti selama disusun
    const b = ac.createBuffer(2, kiri.length, LAJU); b.copyToChannel(kiri, 0); b.copyToChannel(kanan, 1);
    const sumber = ac.createBufferSource(), gain = ac.createGain(), t = ac.currentTime; sumber.buffer = b; sumber.loop = true;
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(1, t + (kini ? 1.1 : 0.7)); sumber.connect(gain).connect(utama); sumber.start();
    lepas(kini, 1.1); kini = { kunci, sumber, gain };
  } catch { if (mau === kunci) mau = null; }
};
export const hentiMusik = () => { mau = null; if (ac && kini) lepas(kini, 0.5); kini = null; pekerja?.terminate(); pekerja = null; };
// Mengecil sebentar supaya bunyi pengumuman besar terdengar.
export const redupMusik = (ya) => { if (ac) utama.gain.setTargetAtTime(ya ? KERAS * REDUP : KERAS, ac.currentTime, ya ? 0.05 : 0.35); };
export const keadaanMusik = () => ({ kunci: kini?.kunci || null, konteks: ac?.state || null });
