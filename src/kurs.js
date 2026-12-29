/* Perkiraan harga dalam Ringgit untuk tampilan Bahasa Melayu. Tagihan tetap dalam Rupiah; angka RM hanya membantu pembeli
   Malaysia membayangkan harganya. Kurs dari Frankfurter (kurs acuan bank sentral, tanpa kunci), disimpan sehari di perangkat.
   Gagal dimuat → perkiraannya tidak ditampilkan, harga Rupiah tetap seperti biasa. */
const KEY = 'talqeeh_kurs_myr';
const URL_KURS = 'https://api.frankfurter.dev/v1/latest?base=MYR&symbols=IDR';
const SEHARI = 24 * 3600e3;

// Kurs di luar rentang ini pasti salah baca: lebih baik tidak ditampilkan daripada menyesatkan.
export const kursWajar = (rate) => { const n = Number(rate); return Number.isFinite(n) && n >= 1500 && n <= 15000 ? n : null; };

// Di bawah RM20 sen-nya berarti (talkhis); di atasnya cukup ringgit bulat. Dibulatkan ke atas supaya bank tidak menagih lebih dari yang tertulis.
export const ringgit = (idr, rate) => {
  const r = kursWajar(rate), n = Number(idr);
  if (!r || !(n > 0)) return null;
  const rm = n / r;
  return rm < 20 ? `RM${(Math.ceil(rm * 10 - 1e-9) / 10).toFixed(2)}` : `RM${Math.ceil(rm - 1e-9).toLocaleString('en-US')}`;
};

export const bacaKurs = (raw, now = Date.now()) => {
  try {
    const v = JSON.parse(raw || 'null');
    return v && kursWajar(v.rate) && now - v.at >= 0 && now - v.at < SEHARI ? v.rate : null;
  } catch { return null; }
};

let sedang = null;
export const muatKurs = () => {
  let ada = null;
  try { ada = bacaKurs(localStorage.getItem(KEY)); } catch {}
  if (ada) return Promise.resolve(ada);
  if (!sedang) {
    sedang = fetch(URL_KURS, { signal: AbortSignal.timeout?.(8000) })
      .then(r => (r.ok ? r.json() : null))
      .then(j => {
        const rate = kursWajar(j?.rates?.IDR);
        if (rate) { try { localStorage.setItem(KEY, JSON.stringify({ rate, at: Date.now() })); } catch {} }
        return rate;
      })
      .catch(() => null)
      .finally(() => { sedang = null; });
  }
  return sedang;
};
