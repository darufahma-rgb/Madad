/* Penjaga mutu gambar 3D Talqeeh Boardgame. Kalau perangkatnya benar-benar kewalahan, bebannya diturunkan setahap demi setahap: pantulan
   lantai, lalu kerapatan gambar, lalu pantulan papan dan pijarnya. Kerapatannya tidak pernah turun di bawah `dasar`, jadi tidak burem.
   iPhone dalam Mode Daya Rendah hanya menampilkan 30 gambar per detik seringan apa pun gambarnya. Itu bukan kewalahan, jadi 30 gambar per
   detik dianggap cukup, dan penurunan yang tidak membuatnya lebih mulus dibatalkan. Dipakai monopoli-3d.js dan monopoli-pentas.js. */
const JENDELA = 40, BERAT = 0.041, SERET = 0.023, PARAH = 0.062;

export class PenjagaMutu {
  /* `rapat`: piksel gambar tiap piksel layar. `halus`: false kalau gambarnya memang dibatasi 30 per detik (lobi). */
  constructor({ tingkat, rapat, dasar = 1.5, halus = true }) { this.tingkat = tingkat; this.rapat = rapat; this.dasar = Math.min(rapat, dasar); this.halus = halus; this.isi = []; this.lewati = 30; this.coba = null; this.sudahCoba = !halus; }

  turun() {
    if (this.tingkat > 1) this.tingkat--; else if (this.rapat > Math.max(2, this.dasar)) this.rapat = Math.max(2, this.dasar, this.rapat - 0.25); else if (this.tingkat) this.tingkat--; else if (this.rapat > this.dasar) this.rapat = Math.max(this.dasar, this.rapat - 0.25); else return false;
    return true;
  }
  // `dt`: detik sejak gambar sebelumnya. Hasilnya true kalau tingkat atau rapatnya berubah.
  catat(dt) {
    if (dt > 0.25) return false; if (this.lewati > 0) { this.lewati--; return false; }
    this.isi.push(dt); if (this.isi.length < JENDELA) return false;
    const t = this.isi.sort((a, b) => a - b)[JENDELA >> 1]; this.isi = []; this.lewati = 8;
    // Hasil percobaan: kalau tidak lebih mulus, kembali ke semula.
    if (this.coba) { const c = this.coba; this.coba = null; this.sudahCoba = true; if (t > c.t * 0.85) { this.tingkat = c.tingkat; this.rapat = c.rapat; return true; } return false; }
    if (t > BERAT) { if (this.turun()) return true; if (t > PARAH && this.rapat > 1) { this.dasar = this.rapat = Math.max(1, this.rapat - 0.25); return true; } return false; }
    if (t > SERET && !this.sudahCoba && this.tingkat > 1) { this.coba = { t, tingkat: this.tingkat, rapat: this.rapat }; this.tingkat--; return true; }
    return false;
  }
}

/* Kerapatan awal: `dpr` layarnya, `kecil` untuk HP, `kuat` kalau memorinya lega (iPhone tidak menyebutkannya, jadi dianggap kuat). */
export const rapatAwal = (dpr, kecil, kuat) => Math.min(dpr || 1, kecil ? (kuat ? 2.5 : 2) : 2);
// Saat tenang cukup 30 gambar per detik, berapa pun kecepatan layarnya. `jeda`: milidetik sejak gambar terakhir.
export const waktunya = (jeda, cepat) => cepat || jeda > 27;
