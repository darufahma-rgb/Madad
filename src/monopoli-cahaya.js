/* Efek cahaya dunia 3D Talqeeh Boardgame, dipasang lewat Kilau.terangi (monopoli-kilau.js):
   - Cahaya awan: terang dan teduh yang lebar, bergeser pelan di atas kota.
   - Berkas sinar: udara di sela bangunan diterangi matahari, dihitung menembus peta bayangannya, jadi gedung yang menghalangi
     memotong berkasnya. Di lobi, mataharinya kelihatan, jadi berkasnya memancar dari sana dan terhalang menara dan kubah.
   - Cahaya di udara: lampu jalan, aura pemain, dan kilatan menerangi udara di sekitarnya, dihitung sepanjang garis pandang tiap titik
     sampai benda di belakangnya, jadi yang berdiri di depan lampu tetap memotong cahayanya.
   - Lampu jalan: menerangi tembok, orang, dan mobil di dekatnya waktu malam.
   - Cahaya dekat: dua lampu yang bergerak, untuk aura pemain yang jalan dan kilatan kejadian besar.
   - Pantulan warna: sisi yang teduh kena warna langit dari atas dan warna tanah dari bawah. */
import { CanvasTexture, DataTexture, LinearFilter, Matrix4, NoBlending, ShaderMaterial, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';

const LAYAR = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
export const layar = (uniforms, fragmentShader, lain) => new ShaderMaterial({ uniforms, vertexShader: LAYAR, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false, ...lain });

const LUAS = 48;   // lebar daerah peta lampu, dalam satuan papan
// uAwan: kuat, jam. Titiknya digeser searah sinarnya dulu, jadi terang di atap dan di tanah di bawahnya sambung.
const AWAN = `uniform vec2 uAwan; uniform vec3 uSurya;
  vec2 jatuh(vec3 p) { return p.xz - uSurya.xz / uSurya.y * p.y; }
  float awan(vec2 q) { float t = uAwan.y; return smoothstep(-0.75, 0.85, sin(q.x * 0.33 + t * 0.13 + 1.6 * sin(q.y * 0.17 + t * 0.05)) + sin(q.y * 0.39 - t * 0.1 + 1.3 * sin(q.x * 0.21 + 0.8))); }`;
export const BACA_CAHAYA = `${AWAN} uniform vec4 uTitikL[2]; uniform vec3 uWarnaL[2], uWarnaLampu; uniform sampler2D uLampu; uniform float uKakiLampu;
  // Cahaya dari yang dekat di titik p yang menghadap n (satuan dunia).
  vec3 sinarDekat(vec3 p, vec3 n) {
    vec3 w = vec3(0.0);
    for (int i = 0; i < 2; i++) { if (uTitikL[i].w <= 0.0) continue; vec3 d = uTitikL[i].xyz - p; float j = length(d), a = max(0.0, 1.0 - j / uTitikL[i].w); w += uWarnaL[i] * a * a * (0.35 + 0.65 * max(0.0, dot(n, d / max(j, 0.01)))); }
    if (uWarnaLampu.r > 0.0) { float y = p.y - uKakiLampu; w += uWarnaLampu * texture2D(uLampu, p.xz / ${LUAS.toFixed(1)} + 0.5).r * exp(-abs(y - 1.1) * 0.42) * (0.75 - 0.25 * n.y); }
    return w;
  }`;

export const uCahaya = () => {
  const hitam = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); hitam.needsUpdate = true; const kosong = new DataTexture(new Uint8Array(4), 1, 1); kosong.needsUpdate = true;
  return { hitam, kosong, u: { uAwan: { value: new Vector2() }, uSurya: { value: new Vector3(0, 1, 0) }, uTitikL: { value: [new Vector4(), new Vector4()] }, uWarnaL: { value: [new Vector3(), new Vector3()] }, uWarnaLampu: { value: new Vector3() }, uLampu: { value: hitam }, uKakiLampu: { value: 0 }, uPantulA: { value: new Vector3(1, 1, 1) }, uPantulB: { value: new Vector3(1, 1, 1) } } };
};

// Peta terang lampu jalan dilihat dari atas. `titik`: [x, z] tiap lampu.
export const petaLampu = (titik, jari = 4.4) => {
  const c = document.createElement('canvas'), g = c.getContext('2d'), k = 256 / LUAS; c.width = c.height = 256; g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter';
  for (const [x, z] of titik) { const a = (x + LUAS / 2) * k, b = (z + LUAS / 2) * k, s = g.createRadialGradient(a, b, 0, a, b, jari * k); [[0, 1], [0.25, 0.62], [0.55, 0.2], [1, 0]].forEach(([u, v]) => s.addColorStop(u, `rgba(255,255,255,${v})`)); g.fillStyle = s; g.fillRect(0, 0, 256, 256); }
  const t = new CanvasTexture(c); t.flipY = false; t.generateMipmaps = false; t.minFilter = LinearFilter; return t;
};

// Terang udara di sepanjang garis pandang dari o ke arah d sejauh J, kena lampu di p. Yang jauh dari lampunya dipotong jadi nol.
const HALO = `uniform vec4 uTitikL[2]; uniform vec3 uLampuU[12]; uniform float uAdaLampu;
  float udara(vec3 o, vec3 d, float J, vec3 p, float inti, float batas) { vec3 q = p - o; float b = dot(q, d), h = sqrt(max(0.0, dot(q, q) - b * b) + inti); return max(0.0, (atan((J - b) / h) + atan(b / h)) / h - batas); }
  vec3 halo(vec3 o, vec3 d, float J) {
    vec3 w = vec3(0.0); if (uAdaLampu > 0.0) for (int i = 0; i < 12; i++) w.x += udara(o, d, J, uLampuU[i], 0.1, 0.95);
    if (uTitikL[0].w > 0.0) w.y = udara(o, d, J, uTitikL[0].xyz, 0.5, 3.6 / uTitikL[0].w); if (uTitikL[1].w > 0.0) w.z = udara(o, d, J, uTitikL[1].xyz, 0.4, 5.0 / uTitikL[1].w);
    return w * vec3(0.13, 0.14, 0.26);
  }`;

/* Berkas sinar dan cahaya di udara, digambar kecil lalu diratakan. Hasilnya: matahari (r), lampu jalan (g), aura (b), kilatan (a). `surya`: letak matahari di layar [0..1, 0..1 dari bawah] kalau kelihatan; tanpa itu
   berkasnya dihitung menembus udara setinggi `lantai` sampai `atas`. `papan`: setengah lebar papan; di atasnya berkasnya diredupkan supaya
   nama tempat dan harganya tetap terbaca. */
export class Berkas {
  constructor(kilau, { surya, lantai = 0, atas = 7, papan = 0, bola = [] }) {
    this.k = kilau; this.surya = surya; this.t = [0, 1].map(() => new WebGLRenderTarget(8, 8, { type: kilau.halus, depthBuffer: false })); const { u } = kilau, uT = { value: kilau.jarak.texture };
    const uUdara = this.uUdara = { uP: { value: new Vector4() }, uMata: { value: new Matrix4() }, uTengah: u.uTengah, uTitikL: u.uTitikL, uAdaLampu: { value: bola.length ? 1 : 0 }, uLampuU: { value: Array.from({ length: 12 }, (_, i) => new Vector3(...(bola[i] || [0, -99, 0]))) } };
    const MATA = `uniform mat4 uMata; uniform vec4 uP; uniform float uTengah; varying vec2 vUv; ${HALO} vec3 pandang() { return mat3(uMata) * vec3((vUv * 2.0 - 1.0 + uP.zw) / uP.xy, -1.0); }`;
    const ACAK = 'float acakB = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));';
    this.cari = surya ? layar({ uT, uSurya2: { value: new Vector2() }, uRasio: { value: 1 }, ...uUdara }, `uniform sampler2D uT; uniform vec2 uSurya2; uniform float uRasio; ${MATA}
      void main() {
        ${ACAK} vec2 g = uSurya2 - vUv; float w = 0.0;
        for (int i = 0; i < 20; i++) { vec2 k = vUv + g * (float(i) + acakB) / 20.0; float langit = texture2D(uT, k).a < 0.5 ? 1.0 : 0.0; w += langit * exp(-length((k - uSurya2) * vec2(uRasio, 1.0)) * 4.2); }
        float a = atan(g.y, g.x * uRasio), garis = 0.72 + 0.28 * sin(a * 23.0) * sin(a * 9.0 + 1.0); vec4 c = texture2D(uT, vUv); vec3 v = pandang(); float n = length(v);
        gl_FragColor = vec4(w / 20.0 * exp(-length(g * vec2(uRasio, 1.0)) * 0.9) * garis, halo(uMata[3].xyz, v / n, (c.a < 0.5 ? uTengah * 4.0 : c.r + uTengah) * n));
      }`) : layar({ uT, ...uUdara, uAwan: u.uAwan, uSurya: u.uSurya, uPeta: { value: null }, uMatriks: { value: new Matrix4() }, uLapis: { value: new Vector3(lantai, atas, papan) }, uSisi: { value: new Vector2(1, 0) } }, `uniform sampler2D uT; uniform highp sampler2DShadow uPeta; uniform mat4 uMatriks; uniform vec3 uLapis; uniform vec2 uSisi; ${MATA} ${AWAN}
      void main() {
        ${ACAK} vec4 c = texture2D(uT, vUv); float jauh = c.a < 0.5 ? uTengah * 1.6 : c.r + uTengah;
        vec3 o = uMata[3].xyz, v = pandang(); float nV = length(v); vec3 dekatU = halo(o, v / nV, jauh * nV), kena0 = abs(o + v * jauh); float redup = 1.0 - 0.8 * (1.0 - smoothstep(uLapis.z, uLapis.z + 1.4, max(kena0.x, kena0.z))); float dekat = (uLapis.y - o.y) / min(v.y, -0.001); jauh = min(jauh, (uLapis.x - o.y) / min(v.y, -0.001));
        if (jauh <= dekat) { gl_FragColor = vec4(0.0, dekatU); return; }
        float w = 0.0, n = 0.0; for (int i = 0; i < 16; i++) {
          vec3 p = o + v * mix(dekat, jauh, (float(i) + acakB) / 16.0); vec3 s = (uMatriks * vec4(p, 1.0)).xyz; vec2 q = jatuh(p); float tebal = exp(-(p.y - uLapis.x) * 0.16), kena = s.x < 0.0 || s.x > 1.0 || s.y < 0.0 || s.y > 1.0 ? 1.0 : texture(uPeta, vec3(s.xy, s.z - 0.001));
          float a = dot(q, uSisi), t = uAwan.y, lajur = smoothstep(0.3, 0.95, sin(a * 1.15 + t * 0.09) * 0.6 + sin(a * 2.7 - t * 0.06 + 1.0) * 0.32 + sin(a * 0.47 + 2.0) * 0.4); // Debu yang melayang di dalam berkasnya.
          float debu = 0.84 + 0.16 * sin(p.x * 1.5 + t * 0.32 + 1.5 * sin(p.y * 1.9 + p.z * 1.2 - t * 0.24)); w += tebal * kena * lajur * debu * (0.65 + 0.35 * awan(q)); n += tebal;
        }
        float isi = 1.0 - exp(-(jauh - dekat) * length(v) * 0.16); gl_FragColor = vec4(w / n * isi * redup * mix(1.0, 0.45, smoothstep(0.35, 1.5, vUv.x + 1.0 - vUv.y)), dekatU);
      }`);
    this.rata = layar({ uT: { value: null }, uG: { value: new Vector2() } }, 'uniform sampler2D uT; uniform vec2 uG; varying vec2 vUv; void main() { vec4 w = texture2D(uT, vUv) * 0.24; for (int i = 1; i < 4; i++) { float b = 0.2 - float(i) * 0.04; w += (texture2D(uT, vUv + uG * float(i)) + texture2D(uT, vUv - uG * float(i))) * b; } gl_FragColor = w; }');
  }
  hitung(kamera) {
    const { k, t: [a, b] } = this, u = this.cari.uniforms, s = k.m.shadow, bagi = k.tingkat > 1 ? 3 : 4, x = Math.max(8, Math.round(k.ukuran.x / bagi)), y = Math.max(8, Math.round(k.ukuran.y / bagi)); if (a.width !== x || a.height !== y) this.t.forEach(q => q.setSize(x, y));
    const P = kamera.projectionMatrix.elements; this.uUdara.uP.value.set(P[0], P[5], P[8], P[9]); this.uUdara.uMata.value.copy(kamera.matrixWorld);
    if (this.surya) { u.uSurya2.value.set(...this.surya(x / y)); u.uRasio.value = x / y; }
    else {
      const L = k.u.uSurya.value, v = this.v ||= new Vector3(); kamera.getWorldDirection(v); u.uPeta.value = s.map.depthTexture; u.uMatriks.value.copy(s.matrix);
      // Lajurnya sejajar bidang antara arah pandang dan arah sinar, jadi dari kamera ini tampak sebagai berkas yang utuh.
      u.uSisi.value.set(v.z - L.z / L.y * v.y, -(v.x - L.x / L.y * v.y)).normalize();
    }
    const g = this.rata.uniforms; k.lukis(this.cari, a); g.uT.value = a.texture; g.uG.value.set(1.4 / x, 0); k.lukis(this.rata, b); g.uT.value = b.texture; g.uG.value.set(0, 1.4 / y); k.lukis(this.rata, a); return a.texture;
  }
  dispose() { this.t.forEach(x => x.dispose()); this.cari.dispose(); this.rata.dispose(); }
}
