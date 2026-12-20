/* PDF talkhis buatan Talqeeh (src/talkhis-cetak.js) yang diunggah lagi ke AI Partner: kop, kaki halaman, catatan pembuka,
   dan halaman ajakannya bukan isi kitab, jadi dibuang dari teks tiap halaman.
   PDF yang dicetak sebelum 19 Des 2026 memakai huruf Type3 yang di sebagian perangkat (iPad) hilang, sehingga yang terbaca
   hanya kop dan kaki halaman. Halaman seperti itu dilaporkan `kosong`, bukan disimpan sebagai materi. */
const KAKI = /(?:\[(?:hamisy|hlm)\]\s*)?(?:Talkhis ini disusun oleh|Disusun dengan|Talkhis prepared by|Prepared with|Made with) Talqeeh\s*[·•.|-]\s*talqeeh\.id[ \t]*[٠-٩\d]{0,4}/gi;
const CATATAN = /(?:Talkhis ini disusun (?:oleh|dengan)|This talkhis was (?:prepared|made) (?:by|with)) Talqeeh \(talqeeh\.id\)\.[\s\S]{0,260}?(?:(?:resmi|rasmi) kuliah|faculty publication|sebelum dihafal)\.?/gi;
const AJAKAN = /Sudah dibaca\? Lanjut belajar di Talqeeh|Sudah dibaca\? Teruskan belajar di Talqeeh|Finished reading\? Keep studying on Talqeeh|Mau talkhis untuk maddah lain\?|Mau bikin talkhis seperti ini\?/i;
const tanpaHarakat = (s) => s.replace(/[\u064B-\u0652\u0670]/g, '');
const barisKop = (l) => /^\s*Talqeeh\s*$/i.test(l) || /^\s*(?:\[hlm\])?\s*[٠-٩\d]{0,4}\s*$/.test(l)
  || /^\s*(?:Talqeeh\s+)?تلخيص .*·\s*(?:الفرقة|الصف|السنة)/.test(tanpaHarakat(l));
const jumlahHuruf = (t) => (t.match(/\p{L}/gu) || []).length;

// { text, kop, ajakan, kosong }: kop = halaman talkhis Talqeeh; kosong = tidak ada isi selain kop. Teks lain tidak disentuh.
export const buangKopTalqeeh = (raw) => {
  const asli = String(raw || '');
  if (AJAKAN.test(asli) && /talqeeh\.id/i.test(asli)) return { text: '', kop: true, ajakan: true, kosong: false };
  const tanpa = asli.replace(CATATAN, '').replace(KAKI, '');
  if (tanpa === asli) return { text: asli, kop: false, ajakan: false, kosong: false };
  const baris = tanpa.replace(/^\s*Talqeeh\s+(?=\S|$)/i, '').split('\n');
  // Baris pertama berisi karakter kosong = kop Arab yang hurufnya tidak terpetakan.
  if ((baris[0].match(/\u0000/g) || []).length > 2) baris.shift();
  const text = baris.filter(l => !l.trim() || !barisKop(l)).join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return jumlahHuruf(text) < 15 ? { text: '', kop: true, ajakan: false, kosong: true } : { text, kop: true, ajakan: false, kosong: false };
};
