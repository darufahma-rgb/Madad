import { useState, useEffect, useRef, useCallback } from 'react';
import { buatAwan } from './game-progres.js';
/* Talqeeh — menyambungkan progres game Talqeeh World ke akun, untuk halaman #/seribu-menara (src/pages/seribu-menara.jsx).
   Aturan gabungnya ada di src/game-progres.js. Yang diurus di sini: kapan game boleh dipasang, kapan progresnya dikirim,
   dan kapan game perlu dimuat ulang karena ada progres yang lebih baru dari perangkat lain. */

const KIRIM_MS = 180000;                 // selama main, dikirim tiap tiga menit. Kejadian penting dan saat game ditutup tetap langsung dikirim
const TUNGGU_MS = 1500, TUNGGU_BARU_MS = 8000;  // batas menahan game selagi progres akun diambil; perangkat yang belum punya progres menunggu lebih lama
const MAKS_ULANG = 3;                    // pengaman, supaya game tidak dimuat ulang terus
const BATAS_KEEPALIVE = 60000;           // browser menolak kiriman keepalive di atas 64 KB

// Pesan game yang bukan tanda pemain sudah mulai, dan pesan yang layak langsung disimpan.
const BELUM_MULAI = new Set(['muat', 'ready', 'layar', 'ketik', 'keluar']);
const PENTING = new Set(['beres', 'hari', 'rapor', 'akhir', 'baju', 'belanja']);

/* Token disimpan sebentar supaya kiriman saat aplikasi ditutup bisa langsung berangkat, tanpa menunggu apa pun dulu.
   fetchLater tidak dipakai: jawabannya (nomor simpanan yang baru) tetap dibutuhkan kalau pemain kembali lagi. */
const kunci = { token: null, habis: 0 };
const ambilToken = async () => {
  try {
    const client = await window.whenSupabaseReady();
    const { data } = await client.auth.getSession();
    kunci.token = data?.session?.access_token || null;
    kunci.habis = (data?.session?.expires_at || 0) * 1000 - 60000;
  } catch { kunci.token = null; kunci.habis = 0; }
};
const panggil = async (body) => {
  if (!kunci.token || Date.now() > kunci.habis) await ambilToken();
  if (!kunci.token) return null;
  const isi = JSON.stringify(body);
  try {
    const r = await window.authFetch('/api/login?action=game-save', { method: 'POST', body: isi, keepalive: isi.length < BATAS_KEEPALIVE / 2 || new Blob([isi]).size < BATAS_KEEPALIVE }, kunci.token);
    if (r.status === 401) kunci.token = null;
    return await r.json();
  } catch { return null; }
};

/* kode: kode member yang sedang masuk (null = tamu). buka: layar game sedang terbuka.
   Kembalian: status untuk ditampilkan, `pasang` (iframe game boleh ada), `pesan(d)` untuk tiap pesan dari game.
   onUlang dipanggil saat game dilepas untuk dimuat ulang. */
export const useProgresAkun = ({ kode, buka, onUlang }) => {
  const [status, setStatus] = useState(kode ? 'memuat' : 'tamu');
  const [pasang, setPasang] = useState(false);
  const awan = useRef(null), terpasang = useRef(false), mulai = useRef(false), ulang = useRef(0), tunda = useRef(0);
  const ulangRef = useRef(onUlang);
  ulangRef.current = onUlang;

  // Simpan, lalu muat ulang game kalau isinya sudah tertinggal dan tidak ada permainan baru yang hilang karenanya.
  // Kiriman berkala saat sedang dimainkan tidak pernah memuat ulang: game hanya disegarkan saat halamannya dibuka lagi.
  const simpan = useCallback((bolehUlang = true) => awan.current?.simpan().then((r) => {
    if (!r.tertinggal || !terpasang.current || (mulai.current && (!r.bersih || !bolehUlang)) || ulang.current >= MAKS_ULANG) return;
    ulang.current += 1; mulai.current = false;
    ulangRef.current();
    setPasang(false);
  }), []);

  // Pindah halaman dari dalam game: iframe-nya sudah dilepas, kirim yang terakhir. Harus di atas efek `kode`, yang melepas akunnya.
  useEffect(() => () => { terpasang.current = false; awan.current?.simpan(); }, []);

  useEffect(() => {
    if (!kode) { setStatus('tamu'); return; }
    let hidup = true;
    setStatus('memuat');
    const a = buatAwan({ kode, gudang: window.localStorage, panggil, boleh: () => !terpasang.current, kabar: (s) => { if (hidup) setStatus(s); } });
    awan.current = a;
    simpan();
    const onLihat = () => {
      if (document.visibilityState === 'visible') a.segarkan(30000);
      else if (terpasang.current) setTimeout(() => simpan(), 400);   // game ikut menyimpan saat disembunyikan, tapi sesudah halaman ini
      simpan();
    };
    const onSambung = () => simpan();
    document.addEventListener('visibilitychange', onLihat);
    window.addEventListener('pagehide', onSambung);
    window.addEventListener('online', onSambung);
    return () => {
      hidup = false; awan.current = null;
      document.removeEventListener('visibilitychange', onLihat);
      window.removeEventListener('pagehide', onSambung);
      window.removeEventListener('online', onSambung);
    };
  }, [kode]);

  // Layar game terbuka tapi iframe-nya belum ada: ambil progres akun dulu, baru game dipasang dan membaca simpanannya.
  useEffect(() => {
    if (!buka || pasang) return;
    terpasang.current = false;
    let hidup = true;
    const lanjut = () => { if (!hidup) return; hidup = false; terpasang.current = true; setPasang(true); };
    const a = awan.current;
    if (!a) { lanjut(); return; }
    a.segarkan(30000);
    a.ambil().then(lanjut);
    const jam = setTimeout(lanjut, a.adaLokal() ? TUNGGU_MS : TUNGGU_BARU_MS);
    return () => { hidup = false; clearTimeout(jam); };
  }, [buka, pasang]);

  // Sudah terpasang: kirim berkala, dan sekali lagi sesudah game ditutup (iframe-nya sudah hilang, simpanannya sudah final).
  useEffect(() => {
    if (!buka || !pasang) return;
    simpan();   // jawaban yang datang sesudah batas tunggu
    const jam = setInterval(() => { if (document.visibilityState === 'visible') simpan(false); }, KIRIM_MS);
    return () => { clearInterval(jam); clearTimeout(tunda.current); };
  }, [buka, pasang]);
  useEffect(() => {
    if (!buka) return;
    mulai.current = false; ulang.current = 0;
    const a = awan;
    return () => { terpasang.current = false; setPasang(false); a.current?.simpan(); };
  }, [buka]);

  const pesan = useCallback((d) => {
    if (!BELUM_MULAI.has(d.type)) mulai.current = true;
    if (PENTING.has(d.type) || (d.type === 'latihan' && d.langkah === 'selesai')) { clearTimeout(tunda.current); tunda.current = setTimeout(() => simpan(false), 1500); }
  }, []);

  return { status, pasang: buka && pasang, pesan };
};
