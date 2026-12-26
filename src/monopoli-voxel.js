/* Balok-balok kecil (voxel) untuk papan 3D Talqeeh Boardgame. Tanpa three.js supaya bisa diuji langsung
   (scripts/monopoli.test.mjs). Hasilnya daftar segi empat: { pos, nor, warna } yang dirakit di monopoli-3d.js. */

export const acak = (a, b = 0, c = 0) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return x - Math.floor(x); };

export class Voxel {
  constructor(nx, ny, nz) { Object.assign(this, { nx, ny, nz, d: new Uint8Array(nx * ny * nz), warna: [null] }); }
  nomor(w) { if (!w) return 0; let i = this.warna.indexOf(w); if (i < 0) i = this.warna.push(w) - 1; return i; }
  ada(x, y, z) { return x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz ? this.d[x + this.nx * (y + this.ny * z)] : 0; }
  set(x, y, z, w) { if (x >= 0 && y >= 0 && z >= 0 && x < this.nx && y < this.ny && z < this.nz) this.d[x + this.nx * (y + this.ny * z)] = this.nomor(w); return this; }
  // Balok dari pojok (x, y, z) sebesar (w, h, d). Warna null melubangi.
  kotak(x, y, z, w, h, d, c) {
    const n = this.nomor(c), x0 = Math.max(0, x), x1 = Math.min(this.nx, x + w); if (x1 <= x0) return this;
    for (let k = Math.max(0, z); k < Math.min(this.nz, z + d); k++) for (let j = Math.max(0, y); j < Math.min(this.ny, y + h); j++) { const a = this.nx * (j + this.ny * k); this.d.fill(n, a + x0, a + x1); }
    return this;
  }
  // Tiap balok dipecah jadi 2 x 2 x 2 supaya bisa diberi rincian halus. `tambah`: ruang kosong ekstra di atas.
  halus(tambah = 0) {
    const v = new Voxel(this.nx * 2, this.ny * 2 + tambah, this.nz * 2); v.warna = [...this.warna];
    for (let z = 0; z < v.nz; z++) for (let y = 0; y < this.ny * 2; y++) for (let x = 0; x < v.nx; x++) v.d[x + v.nx * (y + v.ny * z)] = this.d[(x >> 1) + this.nx * ((y >> 1) + this.ny * (z >> 1))];
    return v;
  }
  // Balok berwarna `daftar` yang kelihatan dari samping dimundurkan satu lapis: jendela dan pintu jadi menjorok ke dalam.
  jorok(daftar) {
    const n = daftar.map(w => this.warna.indexOf(w)).filter(i => i > 0), buang = [];
    for (let z = 0; z < this.nz; z++) for (let y = 0; y < this.ny; y++) for (let x = 0; x < this.nx; x++) {
      if (!n.includes(this.ada(x, y, z))) continue;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!this.ada(x + a, y, z + b) && this.ada(x - a, y, z - b)) { buang.push(x + this.nx * (y + this.ny * z)); break; }
    }
    buang.forEach(i => { this.d[i] = 0; }); return this;
  }
  // Pola bata: balok sewarna `c` dibagi bongkah `p` x `t`, warnanya diambil dari `ragam`.
  bata(c, ragam, p = 6, t = 3) {
    const n = this.warna.indexOf(c), r = [n, n, ...ragam.map(w => this.nomor(w))]; if (n < 1) return this;
    for (let z = 0; z < this.nz; z++) for (let y = 0; y < this.ny; y++) for (let x = 0; x < this.nx; x++) {
      const i = x + this.nx * (y + this.ny * z); if (this.d[i] !== n) continue;
      const b = Math.floor(y / t), k = Math.floor((x + z + (b % 2) * (p >> 1)) / p); this.d[i] = r[Math.floor(acak(k, b) * r.length)];
    }
    return this;
  }
  // Tabung tegak; r boleh fungsi dari tinggi 0..1 supaya bisa mengecil ke atas.
  tabung(cx, y, cz, r, h, c) {
    for (let j = 0; j < h; j++) {
      const a = typeof r === 'function' ? r(h > 1 ? j / (h - 1) : 0) : r, w = typeof c === 'function' ? c(j) : c, n = Math.ceil(a);
      for (let k = -n; k <= n; k++) for (let i = -n; i <= n; i++) if (Math.hypot(i, k) <= a + 0.15) this.set(cx + i, y + j, cz + k, w);
    }
    return this;
  }
  // Setengah bola di atas (cx, y, cz); tinggi > 1 membuatnya lonjong seperti kubah masjid.
  kubah(cx, y, cz, r, c, tinggi = 1) {
    for (let j = 0; j <= r * tinggi; j++) { const a = Math.sqrt(Math.max(0, r * r - (j / tinggi) ** 2)); if (a > 0.2) this.tabung(cx, y + j, cz, a, 1, c); }
    return this;
  }
}

// Penghalus Scale2x: tiap piksel jadi 2 x 2, sudut miringnya ikut membulat.
const duaKali = (isi) => isi.flatMap((r, y) => {
  const a = [], b = [];
  r.forEach((p, x) => {
    const at = isi[y - 1]?.[x] ?? '.', ba = isi[y + 1]?.[x] ?? '.', ki = r[x - 1] ?? '.', ka = r[x + 1] ?? '.', bebas = at !== ba && ki !== ka;
    a.push(bebas && ki === at ? at : p, bebas && at === ka ? ka : p); b.push(bebas && ki === ba ? ki : p, bebas && ba === ka ? ka : p);
  });
  return [a, b];
});

/* Gambar pixel tokoh dijadikan boneka: dihaluskan dua kali lipat, dan makin ke tengah makin tebal. Garis tepi gelap ('o')
   yang menyentuh luar dibuang, yang di dalam jadi huruf `dalam`. `belakang(huruf, baris)` memberi warna sisi belakang. */
export const gembul = (baris, warna, { dalam = 'R', belakang, samping, tebal = 6 } = {}) => {
  const h0 = baris.length, w0 = Math.max(...baris.map(b => b.length)), di = (x, y) => baris[y]?.[x] || '.', luar = (x, y) => di(x, y) === '.';
  let isi = baris.map((_, y) => Array.from({ length: w0 }, (_, x) => { const c = di(x, y); return c !== 'o' ? c : luar(x - 1, y) || luar(x + 1, y) || luar(x, y - 1) || luar(x, y + 1) ? '.' : dalam; }));
  while (isi.at(-1).every(c => c === '.')) isi.pop();
  isi = duaKali(isi);
  const h = isi.length, w = w0 * 2, kosong = (x, y) => (isi[y]?.[x] ?? '.') === '.';
  const jarak = (x, y) => { for (let n = 1; n < tebal; n++) for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) < n + 0.5 && kosong(x + i, y + j)) return n; return tebal; };
  const v = new Voxel(w, h, tebal * 2 + 1);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = isi[y][x]; if (c === '.' || !warna[c]) continue;
    const n = Math.round(tebal * Math.sqrt(1 - (1 - jarak(x, y) / tebal) ** 2)), sis = samping?.[c] || warna[c];
    for (let z = -n; z <= n; z++) v.set(x, h - 1 - y, tebal + z, z === n ? warna[c] : z < 0 ? belakang?.(c, y >> 1) || sis : sis);
    // Mata berkilau dan pipi merona.
    if (c === 'e' && isi[y - 1]?.[x] !== 'e' && isi[y][x - 1] !== 'e') { v.set(x, h - 1 - y, tebal + n, '#ffffff'); for (const k of [x < w / 2 ? -1 : 1, x < w / 2 ? 0 : 2]) if (isi[y + 2]?.[x + k] === 's') v.set(x + k, h - 3 - y, tebal + n, '#ee9a78'); }
  }
  return v;
};

/* Permukaan yang terlihat saja, segi empat sewarna yang bersebelahan digabung. Titik nol di tengah alas.
   `ao`: gelapnya tiap sudut (0 paling gelap .. 3 terang) karena terhimpit balok di sekitarnya. `kotak`: nomor balok di tiap sudut. */
export const jala = (v, { lantai = true } = {}) => {
  const n = [v.nx, v.ny, v.nz], geser = [v.nx / 2, 0, v.nz / 2], out = [], { d, nx, ny } = v;
  const penuh = (x, y, z) => (y < 0 ? lantai : x >= 0 && z >= 0 && x < nx && y < ny && z < v.nz && d[x + nx * (y + ny * z)] > 0);
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, w = (a + 2) % 3, topeng = new Uint32Array(n[u] * n[w]), p = [0, 0, 0];
    const isi = (i, j) => { p[u] = i; p[w] = j; return penuh(p[0], p[1], p[2]); };
    for (const arah of [1, -1]) {
      if (a === 1 && arah < 0) continue;   // alas tidak pernah kelihatan
      for (let s = 0; s < n[a]; s++) {
        let ada = false;
        for (let j = 0; j < n[w]; j++) for (let i = 0; i < n[u]; i++) {
          const m = i + j * n[u]; topeng[m] = 0;
          p[a] = s; p[u] = i; p[w] = j; const c = d[p[0] + nx * (p[1] + ny * p[2])]; if (!c) continue;
          p[a] = s + arah; if (isi(i, j)) continue;
          const ki = isi(i - 1, j), ka = isi(i + 1, j), ba = isi(i, j - 1), at = isi(i, j + 1);
          const sudut = (x, y, i2, j2) => (x && y ? 0 : 3 - x - y - isi(i2, j2));
          topeng[m] = c | sudut(ki, ba, i - 1, j - 1) << 8 | sudut(ka, ba, i + 1, j - 1) << 10 | sudut(ka, at, i + 1, j + 1) << 12 | sudut(ki, at, i - 1, j + 1) << 14; ada = true;
        }
        if (!ada) continue;
        for (let j = 0; j < n[w]; j++) for (let i = 0; i < n[u];) {
          const c = topeng[i + j * n[u]]; if (!c) { i++; continue; }
          const ao = [c >> 8 & 3, c >> 10 & 3, c >> 12 & 3, c >> 14 & 3];
          let lebar = 1, tinggi = 1;
          if (ao[0] === ao[1] && ao[2] === ao[3]) while (i + lebar < n[u] && topeng[i + lebar + j * n[u]] === c) lebar++;
          if (ao[0] === ao[3] && ao[1] === ao[2]) sampai: for (; j + tinggi < n[w]; tinggi++) for (let k = 0; k < lebar; k++) if (topeng[i + k + (j + tinggi) * n[u]] !== c) break sampai;
          for (let y = 0; y < tinggi; y++) topeng.fill(0, i + (j + y) * n[u], i + lebar + (j + y) * n[u]);
          const titik = (du, dw) => { const q = [0, 0, 0]; q[a] = s + (arah > 0 ? 1 : 0) - geser[a]; q[u] = i + du - geser[u]; q[w] = j + dw - geser[w]; return q; };
          const f = { titik: [titik(0, 0), titik(lebar, 0), titik(lebar, tinggi), titik(0, tinggi)], kotak: [[i, j, s], [i + lebar, j, s], [i + lebar, j + tinggi, s], [i, j + tinggi, s]], ao, nor: [0, 0, 0], warna: v.warna[c & 255] };
          f.nor[a] = arah; if (arah < 0) { f.titik.reverse(); f.kotak.reverse(); f.ao.reverse(); }
          out.push(f); i += lebar;
        }
      }
    }
  }
  return out;
};

/* Letak petak di papan 3D: papan 16 x 16 berpusat di nol, Mulai di pojok depan (+x, +z), jalannya ke kiri, belakang, kanan. */
export const PETAK_W = 2, PETAK_D = 3, SISI = 16;
export const letak3d = (i) => {
  const sisi = Math.floor(i / 6) % 4, n = i % 6, tepi = SISI / 2 - PETAK_D / 2;
  const maju = n ? SISI / 2 - PETAK_D - PETAK_W * (n - 0.5) : tepi;   // jarak dari tengah sisi, turun sepanjang jalan
  const [x, z] = [[maju, tepi], [-tepi, maju], [-maju, -tepi], [tepi, -maju]][sisi];
  // Tulisan dibaca dari arah kamera: sisi datar tegak lurus z, sisi samping tegak lurus x. Sisi 0 dan 3 dekat kamera.
  return { x, z, sisi, pojok: !n, samping: sisi % 2 === 1, depan: sisi === 0 || sisi === 3 };
};
// Titik (kanan, bawah) di dalam petak menurut arah bacanya → titik di papan.
export const dalamPetak = (i, kanan, bawah) => { const p = letak3d(i); return p.samping ? [p.x + bawah, p.z - kanan] : [p.x + kanan, p.z + bawah]; };
export const petakDi3d = (x, z) => {
  for (let i = 0; i < 24; i++) {
    const p = letak3d(i), a = p.pojok ? 1.5 : p.samping ? PETAK_D / 2 : PETAK_W / 2, b = p.pojok ? 1.5 : p.samping ? PETAK_W / 2 : PETAK_D / 2;
    if (Math.abs(x - p.x) <= a && Math.abs(z - p.z) <= b) return i;
  }
  return -1;
};
