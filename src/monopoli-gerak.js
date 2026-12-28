/* Gerakan badan karakter 3D Talqeeh Boardgame, dibuat dari rumus untuk rangka di scripts/aset-monopoli/rangkai-glb.py (berpose T,
   semua tulangnya sejajar sumbu). Gayanya film bisu: ancang-ancang, gerakan besar dan cepat, lalu mantul berhenti.
   Dipakai monopoli-tokoh3d.js. */
import { AnimationClip, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three';

const SUMBU = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)], { sin, cos, abs, min, max, PI } = Math;
const q = (s, a) => new Quaternion().setFromAxisAngle(SUMBU[s], a), kali = (...d) => d.reduce((a, b) => a.multiply(b));
const lembut = (t) => { const x = min(1, max(0, t)); return x * x * (3 - 2 * x); };
// 0 → 1 dengan mantul melewati batasnya, dan jendela yang membuka lalu menutup.
const mantul = (t) => { const x = min(1, max(0, t)); return 1 + 2.4 * (x - 1) ** 3 + 1.4 * (x - 1) ** 2; }, jendela = (u, a, b) => mantul(u / a) * (1 - lembut((u - b) / (1 - b)));
const campur = (a, b, k) => a + (b - a) * k;

/* Sikap: { tulang: Quaternion }, geser badan [x, y, z]. Lengan [turun, ayun, tekuk, lipat]: turun dari pose T, ayun ke depan, siku
   menekuk ke depan, dan siku melipat ke atas. */
const SANTAI = [1.25, 0.1, 0.42, 0];
const lengan = (r, sisi, [turun, ayun, tekuk, lipat = 0], puntir = 0) => { const s = sisi === 'Left' ? 1 : -1; r[`${sisi}Arm`] = kali(q(0, -ayun), q(2, -s * turun), q(0, puntir)); r[`${sisi}ForeArm`] = kali(q(2, s * lipat), q(1, -s * tekuk)); };
const antara = (a, b, k) => a.map((x, i) => campur(x, b[i] || 0, k));

// nama: [lama, (u 0..1, a sudut satu putaran) → { r, geser }]
const GERAK = {
  // Berdiri: bernapas, pinggul berpindah tumpuan, kepala ikut.
  diam: [2.8, (u, a) => { const r = { Hips: q(2, 0.035 * sin(a)), Spine: kali(q(2, -0.05 * sin(a)), q(0, 0.03 * sin(a * 2))), Head: kali(q(1, 0.1 * sin(a + 0.6)), q(2, 0.035 * sin(a - 0.5))) }; lengan(r, 'Left', [1.25 + 0.04 * sin(a * 2), 0.1 + 0.05 * sin(a), 0.42 + 0.06 * sin(a + 1)]); lengan(r, 'Right', [1.25 + 0.04 * sin(a * 2), 0.1 - 0.05 * sin(a), 0.42 - 0.06 * sin(a + 1)]); return { r, geser: [0.012 * sin(a), 0.006 * sin(a * 2) - 0.004, 0] }; }],
  // Gilirannya: melompat-lompat kecil tidak sabar, kedua tangan siap.
  siap: [0.72, (u, a) => { const n = abs(sin(a / 2)), r = { Spine: kali(q(0, 0.08), q(2, 0.05 * sin(a))), Head: q(0, -0.1 + 0.06 * n) }; for (const s of ['Left', 'Right']) lengan(r, s, [1.05 - 0.12 * n, 0.35, 1.25 + 0.2 * n]); return { r, geser: [0, 0.035 * n, 0] }; }],
  tengok: [2.6, (u) => { const k = lembut(u / 0.14) * (1 - lembut((u - 0.42) / 0.12)), l = lembut((u - 0.48) / 0.12) * (1 - lembut((u - 0.84) / 0.14)), y = 0.75 * k - 0.75 * l, r = { Spine: q(1, y * 0.3), Head: kali(q(1, y), q(0, -0.06 * (k + l))) }; lengan(r, 'Left', SANTAI); lengan(r, 'Right', SANTAI); return { r }; }],
  lambai: [2.1, (u) => { const k = jendela(u, 0.18, 0.82), g = sin(u * PI * 9), r = { Hips: q(2, 0.05 * k), Spine: q(2, 0.1 * k), Head: kali(q(2, 0.16 * k), q(1, -0.1 * k)) }; lengan(r, 'Right', antara(SANTAI, [-0.1, 0.1, 0.15, 1.15 + 0.42 * g], k)); lengan(r, 'Left', SANTAI); return { r, geser: [0, 0.012 * k * abs(g), 0] }; }],
  garuk: [2.2, (u) => { const k = jendela(u, 0.2, 0.8), g = sin(u * PI * 16), r = { Head: kali(q(2, -0.2 * k), q(0, 0.1 * k)), Spine: q(2, -0.05 * k) }; lengan(r, 'Right', antara(SANTAI, [-0.35 + 0.05 * g, 0.1, 0.1, 2.0 + 0.1 * g], k)); lengan(r, 'Left', antara(SANTAI, [1.2, 0.1, 0.7], k)); return { r }; }],
  mikir: [3.2, (u, a) => { const k = jendela(u, 0.14, 0.86), r = { Spine: q(1, -0.12 * k), Head: kali(q(2, 0.2 * k + 0.04 * sin(a * 2)), q(0, -0.1 * k)) }; lengan(r, 'Right', antara(SANTAI, [1.0, 0.62, 2.15 + 0.08 * sin(a * 4)], k)); lengan(r, 'Left', antara(SANTAI, [1.12, 0.5, 1.5], k)); r.LeftLeg = q(0, 0.12 * k * max(0, sin(a * 5))); return { r }; }],
  // Lompat setinggi-tingginya, tangan ke atas, sambil berputar sekali.
  lompat: [1.5, (u) => { const jongkok = lembut(u / 0.14) * (1 - lembut((u - 0.14) / 0.08)), t = min(1, max(0, (u - 0.18) / 0.44)), naik = 4 * t * (1 - t), k = lembut((u - 0.14) / 0.1) * (1 - lembut((u - 0.74) / 0.24)), darat = lembut((u - 0.6) / 0.05) * (1 - lembut((u - 0.68) / 0.16)), r = { Hips: q(1, 2 * PI * lembut(t)), Spine: q(0, 0.28 * (jongkok + darat) - 0.1 * k), Head: q(0, -0.18 * k + 0.1 * jongkok) }; for (const s of ['Left', 'Right']) { lengan(r, s, antara(SANTAI, [-0.95, 0.1, 0.22], k)); r[`${s}UpLeg`] = q(0, -0.7 * naik - 0.25 * (jongkok + darat)); r[`${s}Leg`] = q(0, 1.1 * naik + 0.4 * (jongkok + darat)); } return { r, geser: [0, 0.36 * naik - 0.05 * (jongkok + darat), 0] }; }],
  kepal: [1.5, (u) => { const k = jendela(u, 0.2, 0.78), n = abs(sin(u * PI * 4)), r = { Hips: q(1, 0.2 * k), Spine: kali(q(0, 0.12 * k * n), q(2, -0.1 * k)), Head: q(0, -0.12 * k) }; lengan(r, 'Right', antara(SANTAI, [0.35 - 0.75 * n, 0.25, 0.2, 1.75 - 0.9 * n], k)); lengan(r, 'Left', antara(SANTAI, [0.95, -0.25, 1.7], k)); return { r, geser: [0, 0.05 * k * n, 0] }; }],
  tepuk: [1.7, (u) => { const k = jendela(u, 0.14, 0.84), g = 0.5 + 0.5 * sin(u * PI * 14), r = { Spine: q(0, 0.06 * k), Head: kali(q(2, 0.08 * k * sin(u * PI * 7)), q(0, -0.05 * k)) }; for (const s of ['Left', 'Right']) lengan(r, s, antara(SANTAI, [0.62, 1.05, 1.0 + 0.42 * g], k)); return { r, geser: [0, 0.018 * k * g, 0] }; }],
  // Menengadahkan tangan, bersyukur.
  syukur: [2.6, (u, a) => { const k = jendela(u, 0.2, 0.82), r = { Spine: q(0, -0.06 * k), Head: q(0, -0.24 * k) }; for (const s of ['Left', 'Right']) lengan(r, s, antara(SANTAI, [0.98, 0.85, 1.35 + 0.05 * sin(a * 2)], k), (s === 'Left' ? -1 : 1) * 0.5 * k); return { r }; }],
  sedih: [2.8, (u, a) => { const k = lembut(u / 0.16) * (1 - lembut((u - 0.86) / 0.14)), g = sin(a * 3) * lembut((u - 0.2) / 0.1), r = { Hips: q(0, 0.05 * k), Spine: q(0, 0.32 * k), Head: kali(q(0, 0.42 * k), q(1, 0.2 * k * g)) }; for (const s of ['Left', 'Right']) lengan(r, s, antara(SANTAI, [1.42, 0.32, 0.12], k)); return { r, geser: [0, -0.02 * k, 0] }; }],
  kaget: [1.3, (u) => { const t = min(1, u / 0.26), naik = 4 * t * (1 - t), k = lembut(u / 0.07) * (1 - lembut((u - 0.7) / 0.3)), g = sin(u * PI * 24) * (1 - u), r = { Spine: kali(q(0, -0.24 * k), q(2, 0.03 * g)), Head: kali(q(0, -0.16 * k), q(1, 0.05 * g)) }; for (const s of ['Left', 'Right']) { lengan(r, s, antara(SANTAI, [0.05, 0.15, 0.2, 1.45 + 0.12 * g], k)); r[`${s}UpLeg`] = q(0, -0.45 * naik); r[`${s}Leg`] = q(0, 0.7 * naik); } return { r, geser: [0, 0.14 * naik, -0.05 * k] }; }],
  tunjuk: [1.7, (u) => { const k = jendela(u, 0.2, 0.78), r = { Hips: q(1, -0.18 * k), Spine: kali(q(0, 0.12 * k), q(1, -0.2 * k)), Head: q(1, 0.2 * k) }; lengan(r, 'Left', antara(SANTAI, [0.5, 1.35, 0.1], k)); lengan(r, 'Right', antara(SANTAI, [0.75, -0.3, 1.9], k)); return { r }; }],
  // Untuk adegan: mengangkat barang di depan dada, menyuap, dan ketiduran sambil berdiri.
  angkat: [2.6, (u, a) => { const k = lembut(u / 0.08) * (1 - lembut((u - 0.92) / 0.08)), r = { Spine: q(0, -0.14 * k), Head: q(1, 0.08 * sin(a * 2) * k) }; for (const s of ['Left', 'Right']) lengan(r, s, antara(SANTAI, [0.78, 1.3, 0.5], k)); return { r, geser: [0, 0.01 * abs(sin(a * 3)), 0] }; }],
  makan: [2.4, (u) => { const k = jendela(u, 0.14, 0.88), g = 0.5 + 0.5 * sin(u * PI * 8 - 1.4), r = { Spine: q(0, 0.06 * k), Head: q(0, (0.12 - 0.2 * g) * k) }; lengan(r, 'Right', antara(SANTAI, [1.0, 0.62, 1.35 + 0.85 * g], k)); lengan(r, 'Left', antara(SANTAI, [0.95, 0.75, 1.3], k)); return { r, geser: [0, 0.012 * g * k, 0] }; }],
  tidur: [2.4, (u, a) => { const k = lembut(u / 0.2) * (1 - lembut((u - 0.94) / 0.06)), g = 0.5 - 0.5 * sin(a * 1.5 + 1.2), r = { Hips: q(2, 0.07 * sin(a) * k), Spine: q(0, (0.14 + 0.08 * g) * k), Head: kali(q(0, (0.3 + 0.2 * g) * k), q(2, 0.18 * k)) }; lengan(r, 'Left', [1.36, 0.12, 0.25]); lengan(r, 'Right', [1.36, 0.12, 0.25]); return { r }; }],
  // Lari kecil antar petak: kaki terangkat tinggi, tangan mengayun lebar.
  jalan: [0.5, (u, a) => { const r = { Hips: kali(q(1, 0.18 * sin(a)), q(2, 0.05 * sin(a))), Spine: kali(q(1, -0.3 * sin(a)), q(0, 0.16)), Head: kali(q(1, 0.14 * sin(a)), q(0, -0.12)) }; for (const [n, s] of [['Left', 1], ['Right', -1]]) { lengan(r, n, [1.1, -s * 0.95 * sin(a), 1.15]); r[`${n}UpLeg`] = q(0, -s * 0.85 * sin(a)); r[`${n}Leg`] = q(0, 0.95 * max(0, sin(a + (s < 0 ? 0 : PI) + 1.9))); } return { r, geser: [0, 0.03 * abs(cos(a)), 0] }; }],
};
export const SEKALI = Object.keys(GERAK).filter(n => !['diam', 'siap', 'jalan'].includes(n));

const TULANG = ['Hips', 'Spine', 'Head', 'LeftArm', 'LeftForeArm', 'LeftUpLeg', 'LeftLeg', 'RightArm', 'RightForeArm', 'RightUpLeg', 'RightLeg'];
let jadi = null;   // putarannya sama untuk semua karakter; yang beda hanya letak pinggulnya
const hitung = () => Object.entries(GERAK).map(([nama, [lama, f]]) => {
  const n = Math.round(lama * 24) + 1, waktu = Array.from({ length: n }, (_, i) => i / (n - 1) * lama), isi = waktu.map(w => f(w / lama, w / lama * 2 * PI)), nol = new Quaternion();
  return { nama, lama, waktu, putaran: TULANG.map(t => isi.flatMap(({ r }) => (r[t] || nol).toArray())), geser: isi.map(x => x.geser || [0, 0, 0]) };
});
// `pinggul`: letak tulang pinggul modelnya. Hasilnya { nama: AnimationClip }.
export const buatGerakan = (pinggul) => Object.fromEntries((jadi ||= hitung()).map(({ nama, lama, waktu, putaran, geser }) => [nama, new AnimationClip(nama, lama, [...TULANG.map((t, i) => new QuaternionKeyframeTrack(`${t}.quaternion`, waktu, putaran[i])), new VectorKeyframeTrack('Hips.position', waktu, geser.flatMap(([x, y, z]) => [pinggul.x + x, pinggul.y + y, pinggul.z + z]))])]));
