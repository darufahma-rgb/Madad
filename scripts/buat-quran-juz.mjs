/* Menyalin juz 1 dan juz 30 dari berkas XML Tanzil (Uthmani) ke src/quran-juz.js, tanpa mengubah satu huruf pun.
   Pakai: node scripts/buat-quran-juz.mjs <quran-uthmani.xml>
   Berkasnya dari https://tanzil.net/download/ : Uthmani, XML, dengan tanda waqaf dan tatweel. */
import { readFileSync, writeFileSync } from 'node:fs';

const NAMA = { 1: 'Al-Fatihah', 2: 'Al-Baqarah', 78: "An-Naba'", 79: "An-Nazi'at", 80: "'Abasa", 81: 'At-Takwir', 82: 'Al-Infithar', 83: 'Al-Muthaffifin', 84: 'Al-Insyiqaq', 85: 'Al-Buruj', 86: 'Ath-Thariq', 87: "Al-A'la", 88: 'Al-Ghasyiyah', 89: 'Al-Fajr', 90: 'Al-Balad', 91: 'Asy-Syams', 92: 'Al-Lail', 93: 'Adh-Dhuha', 94: 'Asy-Syarh', 95: 'At-Tin', 96: "Al-'Alaq", 97: 'Al-Qadr', 98: 'Al-Bayyinah', 99: 'Az-Zalzalah', 100: "Al-'Adiyat", 101: "Al-Qari'ah", 102: 'At-Takatsur', 103: "Al-'Ashr", 104: 'Al-Humazah', 105: 'Al-Fil', 106: 'Quraisy', 107: "Al-Ma'un", 108: 'Al-Kautsar', 109: 'Al-Kafirun', 110: 'An-Nashr', 111: 'Al-Lahab', 112: 'Al-Ikhlas', 113: 'Al-Falaq', 114: 'An-Nas' };
const xml = readFileSync(process.argv[2], 'utf8');
const izin = xml.match(/<!--\s*([\s\S]*?)-->/)[1].trim();
if (!/Tanzil Quran Text \(Uthmani/.test(izin)) throw new Error('Bukan berkas Uthmani dari Tanzil.');
const surah = [...xml.matchAll(/<sura index="(\d+)" name="([^"]+)">([\s\S]*?)<\/sura>/g)].map(([, no, ar, isi]) => ({
  no: Number(no), nama: NAMA[no], ar, basmalah: isi.match(/bismillah="([^"]+)"/)?.[1] || '', ayat: [...isi.matchAll(/<aya index="(\d+)" text="([^"]+)"/g)].map(([, n, teks], i) => { if (Number(n) !== i + 1) throw new Error(`Urutan ayat ${no}:${n}`); return teks; }),
}));
if (surah.length !== 114 || surah.reduce((n, s) => n + s.ayat.length, 0) !== 6236) throw new Error('Jumlah surah atau ayatnya tidak pas.');
const pakai = surah.filter(s => NAMA[s.no]).map(s => (s.no === 2 ? { ...s, ayat: s.ayat.slice(0, 141) } : s));
const baris = pakai.map(({ ayat, ...s }) => `  { ${Object.entries(s).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join(', ')}, ayat: [\n${ayat.map(a => `    ${JSON.stringify(a)},`).join('\n')}\n  ] },`).join('\n');
writeFileSync(new URL('../src/quran-juz.js', import.meta.url), `/* Juz 1 (Al-Fatihah 1 sampai Al-Baqarah 141) dan juz 30, disalin apa adanya oleh scripts/buat-quran-juz.mjs. JANGAN diubah dengan tangan.

${izin}
*/
export const SURAH = [\n${baris}\n];\n`);
console.log(pakai.length, 'surah', pakai.reduce((n, s) => n + s.ayat.length, 0), 'ayat');
