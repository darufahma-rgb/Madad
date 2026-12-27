/* Ikon garis Talqeeh Boardgame: satu goresan di bidang 24 x 24, ujungnya bulat. Dipakai sebagai SVG di tombol dan lembar
   (IkonPetak di monopoli-art.jsx), dan sebagai Path2D di petak papannya. Warnanya selalu dari tempat ia dipasang. */
const o = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const titik = (...p) => p.map(([x, y]) => `M${x} ${y}h.01`).join('');

export const IKON = {
  // Petak istimewa
  mulai: 'M5 21V4M5 4h13l-3 4 3 4H5',
  kartu: 'M12 6.500C10 5 7 4.500 3 4.500v14c4 0 7 .5 9 2 2-1.500 5-2 9-2v-14c-4 0-7 .5-9 2zM12 6.500v14',
  kejutan: 'M4.500 11.500h15V20h-15zM3 7.500h18v4H3zM12 7.500V20M12 7.500C9 7.500 7 6.300 7 4.700 7 2.600 10.600 2.600 12 7.500c1.400-4.900 5-4.900 5-2.800 0 1.600-2 2.800-5 2.800z',
  kitab: 'M5 18.500V5a2 2 0 0 1 2-2h12v18H7a2.250 2.250 0 0 1 0-4.500h12M9 7h6M9 10.500h4',
  tramco: `M4.600 17H3V8a2 2 0 0 1 2-2h10.500l5.500 5.500V17h-1.600M9.400 17h5.200M3 11.500h18M9 6v5.500M14.500 6v5.500${o(7, 17.500, 2.300)}${o(17, 17.500, 2.300)}`,
  syuun: 'M6 3h12M6 21h12M7.500 3v3c0 3 4.500 4 4.500 6s-4.500 3-4.500 6v3M16.500 3v3c0 3-4.500 4-4.500 6s4.500 3 4.500 6v3M10 18.500h4',
  daurah: 'M3 4h18M5 4v10.500h14V4M12 14.500V17M8 21l4-4 4 4M9 8h6M9 11h3.500',
  // Tempat
  kubah: 'M4 21v-7h16v7zM5 14c0-4 4.500-5 7-9 2.500 4 7 5 7 9M12 5V2.500M10 21v-3a2 2 0 0 1 4 0v3',
  menara: 'M9 21V10h6v11M7.500 10h9M10 10V6.500h4V10M10 6.500l2-4 2 4M6.500 21h11M12 13.500V16',
  pasar: 'M4.500 12v8.500h15V12M3 9l2-5h14l2 5M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0zM10 20.500V15h4v5.500',
  flat: `M6 21V3h12v18M3.500 21h17M11 21v-4h2v4${titik([10, 7], [14, 7], [10, 10.500], [14, 10.500], [10, 14], [14, 14])}`,
  taman: 'M12 21v-9M12 16l3-2.500M12 14l-2.500-2M8 16.500a4.300 4.300 0 0 1-1.400-8.200 5.500 5.500 0 0 1 10.800 0A4.300 4.300 0 0 1 16 16.500',
  benteng: 'M4 21V7h3v2.500h3V7h4v2.500h3V7h3v14zM10 21v-4a2 2 0 0 1 4 0v4',
  tower: 'M10 21l1-12.500h2L14 21M8.500 8.500h7M9 5h6v3.500H9zM12 5V2M8 21h8',
  nil: 'M12 3v11M12 3.500c5 2 6.500 6 6.500 10.500H12M9.500 6.500C6.500 8.500 5.500 11 5.500 14h4zM3.500 17h17l-2.500 4H6z',
  museum: 'M3 9l9-5.500L21 9zM5.500 9v8M10 9v8M14 9v8M18.500 9v8M4 17h16M3 20.500h18',
  piramida: 'M2 20L10 5l8 15zM10 5l3.500 15M14.600 13.500L16.500 10 22 20h-4',
  kampus: 'M2 9l10-5 10 5-10 5zM6 11.200V16c3 3 9 3 12 0v-4.800M22 9v6',
  perpus: 'M4 20V4.500h4V20zM8 20V8h4v12zM13.200 8.200l3.900-1L20.500 19l-3.900 1zM3 20h18',
  kuil: 'M3 21h18M5 21l1-13h12l1 13M4 8V4.500h16V8zM9.500 21v-6.500h5V21',
  obelisk: 'M9 18.500L10 6l2-4 2 4 1 12.500zM6.500 18.500h11V21h-11zM12 9v4',
  gunung: 'M2 20L9 6.500l4 7.500 2-3 7 9zM6.900 10.600L9 12l2-1.600',
  balon: 'M12 2.500a7 7 0 0 0-7 7c0 3 3 5.500 5 7.500h4c2-2 5-4.500 5-7.500a7 7 0 0 0-7-7zM10 17v1.800M14 17v1.800M10 18.800h4v2.700h-4zM12 2.500c-3 4-3 10-1.500 14.500M12 2.500c3 4 3 10 1.500 14.500',
  tenda: 'M12 4L2.500 20h19zM12 11.500L8 20M12 11.500L16 20M12 4l1.500-2M12 4l-1.500-2',
  nubia: 'M3 21v-9h9v9zM12 21v-6h9v6zM3 12a4.500 4.500 0 0 1 9 0M6 21v-4h3v4M15.500 18h2',
  bendungan: 'M3 5h18M5 5v8M10 5v8M14 5v8M19 5v8M3 13h18M3 17c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M3 20.500c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0',
  payung: 'M12 4a9 9 0 0 0-9 9h18a9 9 0 0 0-9-9zM12 4V2.500M12 13v8M12 4c-3 3-4 6-4 9M12 4c3 3 4 6 4 9M6.500 21h11',
  oasis: 'M11 17c1.200-4 1.200-6 .3-9M11.300 8C9.500 4.500 6 4 3.500 6M11.300 8C8 7 5.500 9 5 12M11.300 8c1.700-3.500 5.200-4 7.700-2M11.300 8c3.300-1 5.700 1 6.200 4M3 20c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0',
  mercusuar: 'M9 21l1-11h4l1 11M8 10h8M10 10V6h4v4M10 6l2-3.500L14 6M6.500 21h11M17.500 7L21 5.700M17.500 9.200l3.500 1.300M6.500 7L3 5.700M6.500 9.200L3 10.500',
  qaitbay: 'M3 21V11h2v1.700h2V11h2M21 21V11h-2v1.700h-2V11h-2M9 21V5.500h1.800v1.800h2.400V5.500H15V21M2.500 21h19M11 21v-3.500h2V21',
  abbas: 'M3 21v-6h11v6zM4 15c0-3 3-4 4.500-7C10 11 13 12 13 15M17 21V9.500h3.500V21M16.300 9.500h4.900M17.500 9.500l1.250-5 1.250 5M2 21h20',
  perpusalex: 'M3.500 17C3.500 10 9.500 5.500 20.500 5.500c0 7-6 11.500-17 11.500zM3 20.500h18M8 13.500l2.500-2M13 11l2.500-1.500',
  jembatan: 'M2 16h20M2 12c3 0 4-5 5-5s2 5 5 5 4-5 5-5 2 5 5 5M7 7v13M17 7v13M12 12v4',
  sphinx: `M2.500 20v-3.500h10V12M12.500 12V7.500a3.750 3.750 0 0 1 7.500 0V12l1.500 8h-19M12.500 12H20M6.500 16.500V20M15 14.500h3${titik([14.800, 8], [17.800, 8])}`,
  unta: 'M4 20.500V13c0-2 1.500-2.300 2.500-4C8 6.500 10 6.500 11 9.500c1-2.500 3-2.500 4 0 .9 2 2 1.200 2-1.500V5.500h3L21.500 8H18M18 8c1 5.500.2 7.800-1.500 9v3.500M8 20.500V16h5',
  rumah: 'M3.500 11.500L12 4.500l8.500 7M6 9.700V20h12V9.700M10 20v-5h4v5',
  wisma: `M3 21V11h18v10zM3 11l9-5.500 9 5.500M12 5.500V2h4.500v2H12M11 21v-5h2v5${titik([7, 15], [17, 15])}`,
  kbri: 'M4 21h16M6 21v-9h12v9M6 12l6-4 6 4M12 8V2h5.500v3.500H12M10 21v-4.500h4V21',
  markaz: 'M4 21V10.500h16V21M2.500 21h19M4 10.500L12 5l8 5.500M12 5V2M9 21v-4.500a3 3 0 0 1 6 0V21M6.500 14h.01M17.500 14h.01',
  fanus: 'M12 2v2M9 4h6l2.500 4h-11zM7 8l1 10h8l1-10M9 18v3h6v-3M12 8v10',
  // Barang, bekal, dan kekuatan
  uang: `M2.500 6.500h19v11h-19z${o(12, 12, 2.700)}${titik([5.800, 9.500], [18.200, 14.500])}`,
  dadu: `M6 4h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z${titik([8.300, 8.300], [15.700, 8.300], [12, 12], [8.300, 15.700], [15.700, 15.700])}`,
  kantong: 'M9 7L7.500 3h9L15 7M9 7h6c3 2.500 5 6 5 9 0 3-2 5-5 5H9c-3 0-5-2-5-5 0-3 2-6.500 5-9zM14 12c-.8-1-4-1-4 .7 0 1.800 4 1 4 2.700 0 1.700-3.200 1.700-4 .7M12 10v1.300M12 16.800V18',
  buku: 'M5 19V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0-2 2zM5 19a2 2 0 0 0 2 2h12v-4M10 3v7l2-1.500 2 1.500V3',
  teko: 'M6 10.500h11V17a4 4 0 0 1-4 4h-3a4 4 0 0 1-4-4zM17 12.500h1.500a2.500 2.500 0 0 1 0 5H17M6 14l-3-3.500M8 10.500c0-3.500 7-3.500 7 0M11.500 7.800V6M9.500 3.500c0 1 1 1 1 2M13 3c0 1 1 1 1 2',
  kunci: `${o(8, 8, 4.500)}M11.200 11.200L20 20M17 17l2.300-2.300M14 14l2.300-2.300`,
  toa: 'M3.500 10v4l3.500.5L17 19V5L7 9.500zM7 9.500v5M7.500 14.600L8.500 20h3l-.9-3.900M20.500 9.500v5',
  paket: 'M4 8l8-4.500L20 8v9l-8 4.500L4 17zM4 8l8 4.500L20 8M12 12.500v9M8 5.800l8 4.400',
  ransel: 'M6 21V10a6 6 0 0 1 12 0v11zM9 4.800V3h6v1.800M9 21v-6.500h6V21M9.500 10.500h5',
  kompas: `${o(12, 12, 9)}M15.800 8.200l-2.300 5.300-5.300 2.300 2.300-5.300z`,
  berkas: 'M3 5.500h6l2 2.500h10v11.500H3zM7 12.500h10M7 16h6',
  celengan: `M4 11h16v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 14.500h6${o(12, 5.500, 3)}M12 4.700v1.600`,
  karneh: `M2.500 5h19v14h-19zM14.500 10h4M14.500 13.500h3M5.200 16c.6-2.300 6-2.300 6.600 0${o(8.500, 10.300, 2)}`,
  izin: `M6 3h9l4 4v14H6zM15 3v4h4M9 10.500h6${o(12.500, 15.500, 2.200)}`,
  pihak: `${o(12, 12, 9)}M12 3v18M7.500 9.500v5M15.300 10.500h2.700M15.300 13.500h2.700`,
  bantuan: 'M9.500 18h5M10.500 21h3M8.200 14.200a6 6 0 1 1 7.600 0c-.9.8-1.300 1.700-1.300 2.800h-5c0-1.100-.4-2-1.300-2.800z',
  tameng: 'M12 3l8 3v6c0 5-3.500 7.700-8 9.500-4.500-1.800-8-4.500-8-9.500V6zM8.500 12l2.500 2.500 4.500-5',
  kekuatan: 'M13 2.500L5 13.500h6L10.500 21.500 19 10h-6.500z',
  gembok: 'M5.500 11h13v10h-13zM8 11V8a4 4 0 0 1 8 0v3M12 14.700v2.600',
  // Tombol
  peta: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  suara: 'M4 9.500v5h4l5 4.500V5L8 9.500zM16.300 9a4.300 4.300 0 0 1 0 6M18.800 6.500a8 8 0 0 1 0 11',
  bisu: 'M4 9.500v5h4l5 4.500V5L8 9.500zM16.500 9.500l5 5M21.500 9.500l-5 5',
  musik: `M9 17.500V5.500L20 3v12.500M9 9.500L20 7${o(6.500, 17.500, 2.500)}${o(17.500, 15.500, 2.500)}`,
  senyap: `M9 17.500V11M9 6V5.500L20 3v9.500${o(6.500, 17.500, 2.500)}M3.500 3.500l17 17`,
  piala: 'M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4V7a3 3 0 0 0 3.200 3M17 5.500h3V7a3 3 0 0 1-3.200 3M12 14v3.500M8 21h8M9 21c0-2.300 1-3.500 3-3.500s3 1.200 3 3.500',
  sendiri: `${o(10, 8, 4)}M3 21c0-4 3-6.500 7-6.500 1.400 0 2.700.3 3.800.9M18 14.500v6.500M14.750 17.750h6.500`,
  pensil: 'M4 20l1-4.500L16 4.500 19.500 8l-11 11zM13.700 6.800l3.500 3.500',
  wajah: `${o(12, 12, 9)}M8.300 14.300c2 2.700 5.400 2.700 7.400 0${titik([9, 9.500], [15, 9.500])}`,
  topi: 'M4.500 15C4.500 9 7.500 6 12 6s7.500 3 7.500 9M3 15h18v3.500H3zM12 6V4.500',
  baju: 'M8 3.500L3 7l2 4 2-1v10.500h10V10l2 1 2-4-5-3.500c-1 2.300-7 2.300-8 0z',
  tas: 'M5 8h14l1 13H4zM8.500 11V7a3.500 3.500 0 0 1 7 0v4',
  silang: 'M6 6l12 12M18 6L6 18', balik: 'M14.500 5l-7 7 7 7', maju: 'M9.500 5l7 7-7 7', centang: 'M5 12.500l4.700 5L19 7',
};

/* ── Untuk kanvas ── */
const jalur = {};
// Goresan ikon `nama` di kotak bersisi `s` yang tengahnya di (x, y). `warna`: [[tebal, warna], ...] dari yang paling bawah.
export const goresIkon = (g, nama, x, y, s, warna) => {
  const p = (jalur[nama] ||= new Path2D(IKON[nama] || IKON.mulai)), k = s / 24;
  g.save(); g.translate(x - s / 2, y - s / 2); g.scale(k, k); g.lineCap = g.lineJoin = 'round'; for (const [tebal, w] of warna) { g.lineWidth = tebal; g.strokeStyle = w; g.stroke(p); } g.restore();
};

/* Lembar tanda yang berdiri di petak istimewa: koin mengilap dengan ikon garis putih, dan fanus untuk Kairo Malam. */
const KOIN = { kartu: ['#58b7e8', '#1f78c6'], kejutan: ['#ff8fbe', '#d8437f'], kitab: ['#ffcf4a', '#e2940f'], tramco: ['#5fd39a', '#0f8a5a'], daurah: ['#ffab5c', '#e2641c'], syuun: ['#ff8a74', '#cf3a26'] };
export const TANDA = { kolom: 4, sel: 256, isi: [...Object.keys(KOIN), 'fanus'] };
export const lembarTanda = () => {
  const { kolom, sel: s, isi } = TANDA, c = document.createElement('canvas'); c.width = kolom * s; c.height = Math.ceil(isi.length / kolom) * s;
  const g = c.getContext('2d'), bulat = (y, r, w) => { g.fillStyle = w; g.beginPath(); g.arc(s / 2, y, r, 0, 7); g.fill(); };
  isi.forEach((n, i) => {
    g.save(); g.translate(i % kolom * s, Math.floor(i / kolom) * s);
    if (n === 'fanus') { const w = g.createRadialGradient(s / 2, s * 0.55, 6, s / 2, s * 0.55, s * 0.42); w.addColorStop(0, '#fff3b0'); w.addColorStop(1, '#ff9a2c'); g.fillStyle = w; g.beginPath(); g.moveTo(s * 0.3, s * 0.34); g.lineTo(s * 0.7, s * 0.34); g.lineTo(s * 0.66, s * 0.75); g.lineTo(s * 0.34, s * 0.75); g.fill(); goresIkon(g, n, s / 2, s / 2, s * 0.92, [[2.900, '#7a3d06'], [1.500, '#ffe08a']]); }
    else {
      const [a, b] = KOIN[n], w = g.createLinearGradient(0, 20, 0, s - 20); w.addColorStop(0, a); w.addColorStop(1, b);
      bulat(s / 2 + 10, 112, '#8a5a08'); bulat(s / 2, 112, '#ffffff'); bulat(s / 2, 104, '#f2bd45'); bulat(s / 2, 93, w);
      g.save(); g.beginPath(); g.arc(s / 2, s / 2, 93, 0, 7); g.clip(); g.fillStyle = 'rgba(255,255,255,.24)'; g.beginPath(); g.ellipse(s / 2, s * 0.26, 88, 54, 0, 0, 7); g.fill(); g.restore();
      goresIkon(g, n, s / 2, s / 2, 124, [[4.600, 'rgba(6,28,20,.35)'], [2.300, '#ffffff']]);
    }
    g.restore();
  });
  return c;
};
