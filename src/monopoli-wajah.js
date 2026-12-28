/* Ekspresi wajah karakter 3D Talqeeh Boardgame. Wajah aslinya gambar di kulit modelnya; di sini mata dan mulutnya dilukis ulang di
   tempat yang sama waktu ia kedip, senang, sedih, kaget, mikir, berbinar, atau kesal. Letaknya di sumbu kepala: x ke samping, y dari
   leher (0) sampai pucuk kepala (1). Dipakai monopoli-tokoh3d.js. */
import { Color, Matrix4, Vector2, Vector4 } from 'three';

export const MUKA = { biasa: 0, senang: 1, sedih: 2, kaget: 3, mikir: 4, berbinar: 5, kesal: 6 };

/* `mata`: [tengah wajah, jarak ke mata, tinggi mata, letak bola mata], `lebar`: setengah lebar dan tinggi matanya, `mulut`: [x, y, setengah
   lebar]. `kulit`: warna di sekitar matanya. `jenggot`: mulutnya dikelilingi janggut, jadi tidak ditutup kulit dulu. `lentik`: bulu mata. */
const WAJAH = {
  'maba-putra': { mata: [0, 0.185, 0.3, 0.151], lebar: [0.095, 0.085], mulut: [0, 0.142, 0.085], kulit: '#fbaa74' },
  'maba-putri': { mata: [0.014, 0.195, 0.39, 0.155], lebar: [0.108, 0.088], mulut: [0.014, 0.217, 0.078], kulit: '#efb276', lentik: 1 },
  'thalib-putra': { mata: [-0.011, 0.184, 0.268, 0.142], lebar: [0.1, 0.07], mulut: [-0.008, 0.098, 0.065], kulit: '#f4b082' },
  'thalib-putri': { mata: [0, 0.205, 0.352, 0.157], lebar: [0.122, 0.085], mulut: [0, 0.167, 0.08], kulit: '#fab480', lentik: 1 },
  'mulazim-putra': { mata: [-0.01, 0.168, 0.305, 0.136], lebar: [0.09, 0.082], mulut: [-0.006, 0.162, 0.068], kulit: '#e1af86' },
  'mulazim-putri': { mata: [0.008, 0.19, 0.409, 0.146], lebar: [0.112, 0.088], mulut: [0, 0.241, 0.078], kulit: '#f4aa73', lentik: 1 },
  'bahits-putra': { mata: [0.002, 0.183, 0.296, 0.15], lebar: [0.095, 0.082], mulut: [0, 0.112, 0.06], kulit: '#f4ab7c', jenggot: 1 },
  'bahits-putri': { mata: [0.01, 0.205, 0.25, 0.17], lebar: [0.108, 0.078], mulut: [0.014, 0.054, 0.085], kulit: '#f4a87f', lentik: 1 },
  'azhariy-putra': { mata: [0.003, 0.155, 0.206, 0.13], lebar: [0.088, 0.062], mulut: [-0.01, 0.027, 0.058], kulit: '#e09866', jenggot: 1 },
  'azhariy-putri': { mata: [0.003, 0.205, 0.405, 0.15], lebar: [0.125, 0.098], mulut: [0.003, 0.197, 0.09], kulit: '#f0a26a', lentik: 1 },
  'syaikh-putra': { mata: [0, 0.132, 0.263, 0.112], lebar: [0.085, 0.056], mulut: [0, 0.096, 0.06], kulit: '#d2936e', jenggot: 1 },
  'syaikh-putri': { mata: [0.003, 0.21, 0.312, 0.155], lebar: [0.14, 0.092], mulut: [0.003, 0.107, 0.095], kulit: '#eb9966', lentik: 1 },
};
export const adaWajah = (nama) => Object.hasOwn(WAJAH, nama || '');

/* Uniform wajah untuk satu bidak. `mesh`: SkinnedMesh-nya, dipakai mengubah letak titik ke sumbu kepalanya. */
export const siapkanWajah = (nama, mesh) => {
  const w = WAJAH[nama], i = mesh.skeleton.bones.findIndex(b => b.name === 'Head'); if (!w || i < 0) return null;
  const m = new Matrix4().multiplyMatrices(mesh.skeleton.boneInverses[i], mesh.bindMatrix), p = mesh.geometry.attributes.position, v = new Vector4(); let atas = 0;
  for (let k = 0; k < p.count; k++) { v.set(p.getX(k), p.getY(k), p.getZ(k), 1).applyMatrix4(m); if (v.y > atas) atas = v.y; }
  return {
    uKepala: { value: new Matrix4().makeScale(1 / atas, 1 / atas, 1 / atas).multiply(m) }, uMata: { value: new Vector4(...w.mata) }, uLebar: { value: new Vector2(...w.lebar) }, uMulut: { value: new Vector4(...w.mulut, w.jenggot || 0) },
    uKulit: { value: new Color(w.kulit) }, uLentik: { value: w.lentik || 0 }, uWajah: { value: new Vector4(0, 0, 0, 0) },   // uWajah: ekspresi, kedip, detik
  };
};

const PUSAT = `uniform vec4 uMata, uMulut, uWajah; uniform vec2 uLebar; uniform vec3 uKulit; uniform float uLentik; varying vec3 vMuka; varying float vDepan; float tutupMuka = 0.0, rataMuka = 0.0;
  float halusM; float tutupM(float d) { return smoothstep(0.012, -0.008, d); } float isiM(float d) { return smoothstep(halusM, -halusM, d); }
  float lonjong(vec2 p, vec2 r) { return (length(p / r) - 1.0) * min(r.x, r.y); }
  float lengkungM(vec2 p, float l, float a, float b, float tebal) { float x = clamp(p.x, -l, l); return length(vec2(p.x - x, (p.y - (a - b * x * x)) / sqrt(1.0 + 4.0 * b * b * x * x))) - tebal; }
  float bintangM(vec2 p, float r) { float s = atan(p.x, p.y), k = mod(s + 0.6283185, 1.2566371) - 0.6283185; vec2 q = length(p) * vec2(cos(k), abs(sin(k))), a = vec2(r, 0.0), b = r * 0.5 * vec2(cos(0.6283185), sin(0.6283185)), e = b - a; return (e.y * (q.x - a.x) - e.x * (q.y - a.y)) / length(e); }
  vec3 wM(float r, float g, float b) { return pow(vec3(r, g, b), vec3(2.2)); }
  vec3 lukisWajah(vec3 w) {
    if (vDepan < 0.12 || vMuka.y < -0.12 || vMuka.y > 0.75) return w;
    rataMuka = 0.88 * smoothstep(0.12, 0.4, vDepan) * smoothstep(1.0, 0.8, length((vMuka.xy - vec2(uMata.x, 0.27)) / vec2(0.46, 0.44)));   // mukanya terang rata, tanpa bercak bayangan hidung dan pipi
    float e = uWajah.x, kedip = uWajah.y, jam = uWajah.z; vec2 p = vMuka.xy, r = uLebar; halusM = max(fwidth(p.x), 0.0012);
    float sisi = p.x < uMata.x ? -1.0 : 1.0; vec2 q = vec2(abs(p.x - uMata.x) - uMata.y, p.y - uMata.z), k = q; k.x += (uMata.y - uMata.w) * 0.7;
    vec3 tinta = wM(0.13, 0.08, 0.06), putih = wM(1.0, 0.97, 0.92), kulit = uKulit; float mata = lonjong(q, r * vec2(1.06, 1.12)); if (uLentik > 0.5 && vDepan > 0.4) mata = min(mata, lonjong(q - r * vec2(0.78, 0.55), r * vec2(0.46, 0.42)));   // bulu mata aslinya ikut tertutup
    if (e > 0.5) {
      float tutup = tutupM(mata);
      if (e < 1.5) { w = mix(w, kulit, tutup); w = mix(w, tinta, isiM(lengkungM(k, r.x * 0.72, r.y * 0.42, r.y * 1.5 / (r.x * r.x), 0.0165))); }
      else if (e < 2.5) {
        // Kelopaknya turun ke luar, matanya berkaca-kaca.
        float miring = q.y - (r.y * 0.3 - q.x * 0.55); w = mix(w, kulit, isiM(max(mata, -miring))); w = mix(w, tinta, isiM(max(abs(miring) - 0.011, lonjong(q, r * vec2(1.0, 1.3)))));
        float jatuh = fract(jam * 0.55); vec2 a = q - vec2(r.x * 0.25, -r.y * 0.9 - jatuh * 0.2); a.y = a.y > 0.0 ? a.y * 0.55 : a.y; w = mix(w, wM(0.55, 0.85, 1.0), isiM(length(a) - 0.022 * smoothstep(0.0, 0.15, jatuh)) * smoothstep(1.0, 0.75, jatuh));
      } else if (e < 3.5) {
        w = mix(w, kulit, tutup); float b = min(r.y * 1.18, r.x); w = mix(w, tinta, isiM(length(k) - b - 0.008)); w = mix(w, putih, isiM(length(k) - b)); w = mix(w, tinta, isiM(length(k) - b * 0.5)); w = mix(w, putih, isiM(length(k - vec2(0.013, 0.02)) - b * 0.16));
      } else if (e < 4.5) {
        w = mix(w, kulit, tutup); float bola = lonjong(k, r * vec2(0.82, 0.98)); w = mix(w, putih, isiM(bola)); w = mix(w, tinta, isiM(max(bola, lonjong(k - vec2(0.03 * sisi + 0.012 * sin(jam * 1.4) * sisi, r.y * 0.32), r.y * vec2(0.5, 0.6)))));
        w = mix(w, tinta, isiM(lengkungM(k, r.x * 0.85, r.y * 1.02, r.y * 0.42 / (r.x * r.x), 0.012)));
      } else if (e < 5.5) {
        w = mix(w, kulit, tutup); float b = min(r.y * 1.2, r.x) * (1.0 + 0.09 * sin(jam * 9.0)); float g = sin(jam * 3.0) * 0.18; vec2 z = mat2(cos(g), -sin(g), sin(g), cos(g)) * (k + vec2(0.0, 0.004));
        w = mix(w, wM(0.62, 0.3, 0.02), isiM(bintangM(z, b * 1.22) - 0.004)); w = mix(w, wM(1.0, 0.8, 0.16), isiM(bintangM(z, b))); w = mix(w, putih, isiM(length(z - vec2(-0.012, 0.02)) - 0.011));
      } else {
        float miring = q.y - (r.y * 0.22 + q.x * 0.5); w = mix(w, kulit, isiM(max(mata, -miring))); w = mix(w, tinta, isiM(max(abs(miring) - 0.013, lonjong(q, r * vec2(1.0, 1.3)))));
      }
      tutupMuka = tutup;
      if (uLentik > 0.5 && (e < 1.5 || (e > 2.5 && e < 5.5))) { vec2 l = q - vec2(r.x * 0.86, r.y * (e < 1.5 ? -0.15 : 0.62)); w = mix(w, tinta, isiM(max(abs(l.y - l.x * 0.7) - 0.011 * smoothstep(0.075, 0.0, l.x), abs(l.x - 0.028) - 0.04))); }
    }
    if (kedip > 0.02) {
      float batas = mix(r.y * 1.15, -r.y * 0.35, kedip) + (q.x * q.x / (r.x * r.x) - 0.5) * r.y * 0.35 * kedip; w = mix(w, kulit, isiM(max(mata, batas - q.y))); tutupMuka = max(tutupMuka, isiM(mata) * kedip);
      w = mix(w, tinta, isiM(max(abs(q.y - batas) - 0.012, abs(q.x) - r.x * 0.92)) * smoothstep(0.1, 0.35, kedip));
    }
    if (e > 0.5) {
      vec2 m = p - uMulut.xy; float l = max(uMulut.z, 0.062), dekat = isiM(lonjong(m, vec2(l + 0.028, 0.034))); if (uMulut.w < 0.5) { w = mix(w, kulit, dekat); } else w = mix(w, kulit, isiM(lonjong(m, vec2(l * 0.95, 0.02)))); tutupMuka = max(tutupMuka, dekat);
      if (e < 1.5 || (e > 4.5 && e < 5.5)) {
        float buka = 0.9 + 0.1 * sin(jam * 12.0), d = max(lonjong(m - vec2(0.0, 0.016), vec2(l, l * 0.98 * buka)), m.y - 0.016); w = mix(w, tinta, isiM(d - 0.007)); w = mix(w, wM(0.5, 0.1, 0.1), isiM(d)); w = mix(w, wM(0.95, 0.45, 0.42), isiM(max(d, lonjong(m + vec2(0.0, l * 0.82), vec2(l * 0.62, l * 0.5))))); w = mix(w, putih, isiM(max(d, 0.0 - m.y)));
        w = mix(w, wM(1.0, 0.45, 0.4), 0.42 * smoothstep(1.0, 0.2, length((q - vec2(r.x * 0.35, -r.y * 1.45)) / vec2(0.075, 0.04))));
      } else if (e < 2.5) w = mix(w, tinta, isiM(lengkungM(m, l * 0.72, 0.012, 7.5, 0.0095)));
      else if (e < 3.5) { float d = lonjong(m, vec2(l * 0.44, l * 0.62)); w = mix(w, tinta, isiM(d - 0.007)); w = mix(w, wM(0.5, 0.1, 0.1), isiM(d)); }
      else if (e < 4.5) w = mix(w, tinta, isiM(lengkungM(m - vec2(l * 0.35, 0.0), l * 0.5, 0.0, -4.0, 0.009)));
      else w = mix(w, tinta, isiM((abs(m.y - 0.012 * sin(m.x * 85.0)) - 0.009) * step(abs(m.x), l * 0.8) + step(l * 0.8, abs(m.x))));
    }
    return w;
  }`;

// Pasang pelukis wajahnya ke shader bahannya, sebelum warnanya diolah lagi.
export const pasangWajah = (s, u) => {
  Object.assign(s.uniforms, u);
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uKepala; varying vec3 vMuka; varying float vDepan;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMuka = (uKepala * vec4(position, 1.0)).xyz; vDepan = normalize(mat3(uKepala) * normal).z;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${PUSAT}`).replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = lukisWajah(diffuseColor.rgb);')
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, tutupMuka));');   // garis mata aslinya tidak ikut timbul
};
