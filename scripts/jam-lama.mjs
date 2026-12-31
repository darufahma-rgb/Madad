/* Diimpor paling atas oleh tes yang memeriksa harga dan isi paket lama (sebelum LANGSUNG_MULAI, src/termin.js). Sesudah tanggal itu, jam
   tes dimundurkan ke 30 Desember 2026, jadi tes itu tetap memeriksa aturan yang dimaksud kapan pun dijalankan. */
import { LANGSUNG_MULAI } from '../src/termin.js';

const Asli = Date;
if (Asli.now() >= LANGSUNG_MULAI) {
  const geser = Asli.parse('2026-12-30T10:00:00Z') - Asli.now();
  globalThis.Date = class extends Asli {
    constructor(...a) { if (a.length) super(...a); else super(Asli.now() + geser); }
    static now() { return Asli.now() + geser; }
  };
}
