/* Talkhisan kuliah (Live Caption) → versi bagan & PDF yang sama dengan talkhis muqarrar.
   Bedanya: talkhisan kuliah satu dokumen utuh (bukan per judul) dan boleh berbahasa Indonesia. Murni teks supaya bisa dites. */

const polos = (s) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, '');
const SOAL_RE = /muraja['’]?ah|المراجعة/i;

// Soal muraja'ah tidak ikut dibagankan.
const tanpaSoal = (md) => md.split(/^(?=## )/m).filter(b => !SOAL_RE.test(polos(b.match(/^## .*/)?.[0] || ''))).join('');

/* Talkhisan dibagi menjadi potongan yang muat sekali dibagankan AI, hanya di batas judul ("## " / "### ");
   pembahasan yang lebih panjang dari `maks` dipotong di batas baris. */
export const bagianBagan = (md, maks = 9000) => {
  const butir = tanpaSoal(String(md || '').replace(/\r/g, '')).split(/^(?=#{2,3} )/m).flatMap(b => {
    if (b.length <= maks) return [b];
    const out = [''];
    for (const baris of b.split(/(?<=\n)/)) for (let i = 0; i < baris.length; i += maks) {
      const l = baris.slice(i, i + maks);
      if (out[out.length - 1].length + l.length > maks) out.push(l); else out[out.length - 1] += l;
    }
    return out;
  });
  const out = [];
  for (const b of butir) {
    const i = out.length - 1;
    // Sisa yang pendek ikut potongan sebelumnya, supaya tidak ada bagan dari satu-dua baris saja.
    if (i >= 0 && (out[i].length + b.length <= maks || b.length < 800)) out[i] += b;
    else out.push(b);
  }
  return out.map(b => b.trim()).filter(Boolean);
};

// Dokumen bagan satu kuliah untuk dicetak: judul kuliah, lalu isinya.
export const baganKuliah = (title, bagan) => `## ${String(title || '').replace(/\s+/g, ' ').trim() || 'Kuliah'}\n\n${bagan}`;

// Baris terjemah "↳ …" menyatu dengan poin di atasnya saat dicetak.
export const untukCetak = (md) => String(md || '').replace(/^↳/gm, '  ↳');

/* Bagan ikut tersimpan di ringkasan materi, di bawah penanda ini, lalu dipisahkan lagi saat ditampilkan. */
const PENANDA = '\n\n## Versi bagan — التلخيص المشجر\n\n';
export const gabungBagan = (md, bagan) => (bagan ? `${String(md).trimEnd()}${PENANDA}${bagan}` : md);
export const pisahBagan = (md) => {
  const s = String(md || ''), i = s.lastIndexOf(PENANDA);
  return i < 0 ? { teks: s, bagan: '' } : { teks: s.slice(0, i), bagan: s.slice(i + PENANDA.length).trim() };
};
