/* Tampilan bahan dan cahaya dunia 3D Talqeeh Boardgame, dipakai papannya (monopoli-3d.js) dan panggung lobinya (monopoli-pentas.js).
   - Gaya kartun: tiap benda bernada dua, terang dan teduh, dengan peralihan yang lembut, dan bergaris tepi gelap. Warna teduhnya turunan
     warna benda itu sendiri (lebih tua dan lebih jenuh), bukan abu-abu.
   - Bayangan sela: bayangan kecil di badan benda itu sendiri (di bawah dagu, tas, lengan, atap), dihitung dari jarak tiap titik ke kamera.
   - Tekstur prosedural (monopoli-tekstur.js): timbul dan belang tiap bahan, dipasang menurut warna bendanya (UKIR di monopoli-mainan.js);
     cetakan di papannya ikut timbul.
   - Bayangan: di lantai dan papan dihitung sekali tiap kota berubah, tajam di kaki benda dan makin lembut makin jauh.
   - Pantulan: dunianya digambar sekali lagi dari balik bidangnya, memudar menurut tingginya.
   - Cahaya tepi (fresnel) di pinggir benda yang melengkung.
   - Garis tepi: jarak tiap benda dari kamera digambar dulu, lalu garisnya ditarik di mana jaraknya melompat.
   - Cahaya awan, berkas sinar, lampu jalan, dan cahaya aura (monopoli-cahaya.js), dinyalakan lewat `terangi`.
   - Pijar (bloom): hanya dari benda yang memang menyala (jendela, lampu, emas, aura, efek, serta logo dan garis emas di papan), jadi
     warna krem dan hijau di sekitarnya tetap bersih. Intinya tajam, pendarnya lebar.
   - Olahan warna (color grading): gambar yang sudah jadi disalin, lalu warnanya diolah menurut map-nya (`nada` di monopoli-peta.js):
     warna di bagian gelap dan terang, kontras, kejenuhan, dan pinggir layar yang sedikit lebih gelap.
   `tingkat` 2: lengkap. 1: pantulan di papan saja, lebih kecil. 0: tanpa pantulan dan pijar, untuk perangkat yang tersendat. */
import { AddEquation, AlwaysDepth, CustomBlending, Color, FramebufferTexture, HalfFloatType, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, MeshStandardMaterial, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, SRGBColorSpace, ShaderMaterial, UnsignedByteType, Vector2, Vector3, Vector4, WebGLRenderTarget, LinearFilter } from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { BACA_CAHAYA, Berkas, layar, petaLampu, uCahaya } from './monopoli-cahaya.js';
import { BACA_RUPA, lembarRupa } from './monopoli-tekstur.js';

export const PADAT = 1;
const PIJAR = 2, ALAS = 3, KOSONG = 31;   // lapis: benda yang ikut terpantul, yang berpijar, badan papan (hanya terpantul di lantai), dan yang tidak berisi apa-apa
const f = (x) => x.toFixed(4);
// Tandai benda (dan isinya) menurut bahannya, supaya ikut digambar di pantulan dan pijar.
export const lapis = (o, pijar) => { o.traverse(c => { const l = c.material?.userData.lapis; l?.forEach(x => c.layers.enable(x)); if (pijar) c.layers.enable(PIJAR); }); return o; };

const LAYAR = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const MENIMPA = { transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor };
// Pantulan di titik `p`, digeser `geser`, dilembutkan lima titik. Warnanya sudah dikali kepekatannya.
const BACA_PANTUL = `uniform sampler2D uPantul; uniform mat4 uCermin; uniform vec2 uHalus; uniform float uLicin; varying vec3 vDunia;
  vec4 bacaPantul(vec3 p, vec2 geser) {
    if (uLicin <= 0.0) return vec4(0.0);
    vec4 q = uCermin * vec4(p, 1.0); vec2 k = q.xy / q.w + geser; vec4 w = texture2D(uPantul, k) * 0.32;
    w += (texture2D(uPantul, k + uHalus) + texture2D(uPantul, k - uHalus) + texture2D(uPantul, k + vec2(uHalus.x, -uHalus.y)) + texture2D(uPantul, k + vec2(-uHalus.x, uHalus.y))) * 0.17;
    return w * uLicin;
  }`;

// Pinggir bayangan di lantai: warna yang sama, lebih muda dan lebih jenuh.
export const pinggiran = (warna) => { const c = new Color(warna), h = c.getHSL({}); return c.setHSL(h.h, Math.min(1, h.s * 1.1 + 0.1), Math.min(0.3, h.l * 1.4 + 0.03)).convertLinearToSRGB(); };

export class Kilau {
  /* `matahari`: lampu yang membuat bayangannya. `jangkau`: setengah lebar daerah berbayangan. `tepi`: [warna, kuat] cahaya tepi.
     `pijar`: seterang apa pijarnya. `kartun`: { terang, teduh }, warna kedua nadanya. `tinta`: warna garis tepinya. */
  constructor(r, { matahari, jangkau, tingkat = 2, tepi, pijar = 1, kartun = {}, tinta = '#06231a' }) {
    this.r = r; this.m = matahari; this.jangkau = jangkau; this.tingkat = tingkat; this.buang = []; this.bidang = []; this.ukuran = new Vector2();
    matahari.shadow.camera.layers.enable(PADAT); this.kosong = new PerspectiveCamera(); this.kosong.layers.set(KOSONG);
    const t = lembarRupa(), c = uCahaya(); this.buang.push(t, c.hitam, c.kosong); c.u.uSurya.value.copy(matahari.position).normalize();
    this.u = { ...c.u, uCara: { value: 0 }, uBidang: { value: 0 }, uUkir: { value: t }, uJam: { value: 0 }, uPijarC: { value: pijar }, uTepi: { value: new Color(tepi[0]).multiplyScalar(tepi[1]) }, uTengah: { value: 0 }, uSela: { value: null }, uLayar: { value: this.ukuran }, uNada1: { value: new Color(kartun.terang || '#ffffff').multiplyScalar(kartun.kuat || 1) }, uNada2: { value: new Color(kartun.teduh || '#a9bcc4') } };
    this.halus = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? HalfFloatType : UnsignedByteType;
    this.quad = new FullScreenQuad(); this.buang.push(this.quad);
    this.uP = { uT: { value: null }, uPx: { value: new Vector2() }, uKuat: { value: pijar }, uTopeng: { value: null }, uBerkas: { value: c.kosong }, uWarnaB: { value: new Vector3() }, uWarnaU: { value: new Vector3() }, uWarnaL: c.u.uWarnaL, uG: { value: null }, uTitik: { value: new Vector2() }, uGelap: { value: new Vector3(1, 1, 1) }, uTerang: { value: new Vector3(1, 1, 1) }, uNada: { value: new Vector3() }, uSudut: { value: new Color('#04251b').convertLinearToSRGB() } };
    // Dikecilkan bertahap lalu dibesarkan lagi, jadi pendarnya lebar tapi murah.
    this.turun = layar(this.uP, 'uniform sampler2D uT; uniform vec2 uPx; varying vec2 vUv; void main() { vec3 w = texture2D(uT, vUv).rgb * 4.0; w += texture2D(uT, vUv + uPx).rgb + texture2D(uT, vUv - uPx).rgb + texture2D(uT, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(uT, vUv + vec2(-uPx.x, uPx.y)).rgb; gl_FragColor = vec4(w / 8.0, 1.0); }');
    const NAIK = 'uniform sampler2D uT; uniform vec2 uPx; uniform float uKuat; varying vec2 vUv; vec3 naik() { vec2 p = uPx; return (texture2D(uT, vUv + vec2(-p.x * 2.0, 0.0)).rgb + texture2D(uT, vUv + vec2(p.x * 2.0, 0.0)).rgb + texture2D(uT, vUv + vec2(0.0, p.y * 2.0)).rgb + texture2D(uT, vUv - vec2(0.0, p.y * 2.0)).rgb + (texture2D(uT, vUv + p).rgb + texture2D(uT, vUv - p).rgb + texture2D(uT, vUv + vec2(p.x, -p.y)).rgb + texture2D(uT, vUv + vec2(-p.x, p.y)).rgb) * 2.0) / 12.0; }';
    this.naik = layar(this.uP, `${NAIK} void main() { gl_FragColor = vec4(naik() * 0.85, 1.0); }`, { transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor });
    // Terangnya sekaligus jadi kepekatannya, jadi di atas halaman yang terang pun warnanya tidak jadi putih. Di badan karakternya (alfa 0
    // di lembar pertama) pendarnya ditipiskan, jadi yang menyala sekelilingnya dan wajahnya tetap jelas.
    this.tempel = layar(this.uP, `${NAIK} uniform sampler2D uTopeng, uBerkas, uG; uniform vec2 uTitik; uniform vec3 uWarnaB, uWarnaU, uWarnaL[2], uGelap, uTerang, uNada, uSudut;
      const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
      // uNada: kontras, kejenuhan (yang sudah jenuh hampir tidak ditambah), dan gelapnya pinggir layar.
      vec3 olah(vec3 c) {
        c *= mix(uGelap, uTerang, smoothstep(0.08, 0.82, dot(c, LUMA))); c = clamp(c, 0.0, 1.0); c = mix(c, c * c * (3.0 - 2.0 * c), uNada.x);
        float jenuh = max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b)); return clamp(mix(vec3(dot(c, LUMA)), c, 1.0 + uNada.y * (1.0 - jenuh)), 0.0, 1.0);
      }
      // Penghalus tepi: di mana terangnya melompat, titiknya diratakan searah garisnya, jadi garis tepi dan pinggir benda tidak bergerigi.
      vec4 halus() {
        vec4 m = texture2D(uG, vUv); vec2 t = uTitik; vec4 T = vec4(dot(texture2D(uG, vUv + vec2(-t.x, -t.y)).rgb, LUMA), dot(texture2D(uG, vUv + vec2(t.x, -t.y)).rgb, LUMA), dot(texture2D(uG, vUv + vec2(-t.x, t.y)).rgb, LUMA), dot(texture2D(uG, vUv + t).rgb, LUMA));
        float l = dot(m.rgb, LUMA), a = min(l, min(min(T.x, T.y), min(T.z, T.w))), b = max(l, max(max(T.x, T.y), max(T.z, T.w))); if (b - a < max(0.06, b * 0.14)) return m;
        vec2 d = vec2(T.z + T.w - T.x - T.y, T.x + T.z - T.y - T.w); d = clamp(d / (min(abs(d.x), abs(d.y)) + max((T.x + T.y + T.z + T.w) * 0.03, 0.008)), -8.0, 8.0) * t;
        vec4 p = 0.5 * (texture2D(uG, vUv - d / 6.0) + texture2D(uG, vUv + d / 6.0)), q = p * 0.5 + 0.25 * (texture2D(uG, vUv - d * 0.5) + texture2D(uG, vUv + d * 0.5)); float k = dot(q.rgb, LUMA); return k < a || k > b ? p : q;
      }
      void main() {
        vec4 g = halus(), inti = texture2D(uTopeng, vUv), b = texture2D(uBerkas, vUv);
        vec3 w = (naik() + inti.rgb * 0.16) * uKuat * mix(0.2, 1.0, inti.a) + (b.r * uWarnaB + b.g * uWarnaU + b.a * uWarnaL[1]) * mix(0.4, 1.0, inti.a) + b.b * uWarnaL[0] * mix(0.08, 1.0, inti.a);
        w = 1.0 - exp(-w); float k = max(w.r, max(w.g, w.b)); vec4 c = vec4(w + g.rgb * (1.0 - k), k + g.a * (1.0 - k)); if (c.a > 0.004) c.rgb = olah(c.rgb / c.a) * c.a;
        float s = smoothstep(0.42, 0.98, length((vUv - 0.5) * vec2(1.16, 1.06))) * uNada.z; c = vec4(c.rgb * (1.0 - s) + uSudut * s, c.a + (1.0 - c.a) * s);
        gl_FragColor = vec4(clamp(c.rgb + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0, 0.0, c.a), c.a);
      }`);
    this.buang.push(this.turun, this.naik, this.tempel); if (this.halus === HalfFloatType) this.siapkanGaris(tinta);
  }

  /* Nyalakan efek cahayanya. `awan`: sekuat apa teduh awannya. `langit`, `tanah`: warna pantulan ke sisi yang teduh. `lampu`: { titik, kaki,
     warna, kuat, bola: tinggi lampunya dari kaki }. `sinar`: [warna, kuat], dengan `surya`, `lantai`, dan `atas` untuk Berkas. `nada`: olahan
     warnanya { gelap, terang, kontras, jenuh, sudut }. */
  terangi({ awan = 0, langit = '#ffffff', tanah = '#ffffff', lampu, sinar, nada, ...lain }) {
    const { u, uP } = this, warna = (v, w, k) => { const c = new Color(w); v.set(c.r, c.g, c.b).multiplyScalar(k); }; u.uAwan.value.x = awan; warna(u.uPantulA.value, langit, 1.12); warna(u.uPantulB.value, tanah, 1.12);
    if (lampu) { const t = petaLampu(lampu.titik); this.buang.push(t); u.uLampu.value = t; u.uKakiLampu.value = lampu.kaki; warna(u.uWarnaLampu.value, lampu.warna, lampu.kuat); }
    if (nada) { uP.uGelap.value.set(...nada.gelap); uP.uTerang.value.set(...nada.terang); uP.uNada.value.set(nada.kontras, nada.jenuh, nada.sudut); uP.uSudut.value.set(nada.tinta || '#04251b').convertLinearToSRGB(); }
    if (lampu) uP.uWarnaU.value.copy(u.uWarnaLampu.value);
    if (sinar && this.jarak) { this.berkas = new Berkas(this, { ...lain, bola: lampu?.titik.map(([x, z]) => [x, lampu.kaki + lampu.bola, z]) }); this.buang.push(this.berkas); warna(uP.uWarnaB.value, ...sinar); }
  }
  // Lampu bergerak nomor `i` (0 atau 1) di `p`, sejauh `jari`. `warna`: Color.
  sinari(i, p, jari, warna, kuat) { this.u.uTitikL.value[i].set(p.x, p.y, p.z, kuat > 0.004 ? jari : 0); this.u.uWarnaL.value[i].set(warna.r, warna.g, warna.b).multiplyScalar(kuat); }

  /* ── Garis tepi ── Selembar kaca di depan kamera, digambar sesudah benda dan bayangannya tapi sebelum tulisan yang melayang. Garisnya
     selalu jatuh di luar benda yang lebih dekat, jadi gambarnya sendiri tidak tertutup. */
  siapkanGaris(tinta) {
    this.jarak = new WebGLRenderTarget(8, 8, { type: HalfFloatType, minFilter: NearestFilter, magFilter: NearestFilter }); const m = new ShaderMaterial({
      ...MENIMPA, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uT: { value: this.jarak.texture }, uR: { value: new Vector2() }, uTinta: { value: new Color(tinta).convertLinearToSRGB() }, uKabut: { value: new Vector2(1e4, 2e4) } }, vertexShader: LAYAR,
      fragmentShader: `uniform sampler2D uT; uniform vec2 uR, uKabut; uniform vec3 uTinta; varying vec2 vUv;
        // Lompatan jarak ke titik di sebelah, dikurangi miringnya permukaan itu sendiri (dibaca dari titik seberangnya).
        // Hasilnya 0 sampai 1: lipatan baju yang lompatannya kecil bergaris tipis, pinggir bendanya bergaris penuh.
        float lompat(vec4 s, vec4 b, float d0) { if (s.a < 0.5) return 0.0; float m = b.a < 0.5 ? 0.0 : b.r - d0; if (m < 0.0 || m > 1.6) m = 0.0; float a = mix(0.3, 0.12, s.g); return smoothstep(a, a * 3.2, d0 - s.r - m * 1.25); }
        void main() {
          vec4 c = texture2D(uT, vUv); float d0 = c.a < 0.5 ? 900.0 : c.r, n = 0.0, dekat = 900.0;
          // Dua titik yang berseberangan dibaca sekali saja, lalu dipakai untuk dua arah.
          for (int i = 0; i < 8; i++) { float a = float(i) * 0.3926991; vec2 g = vec2(cos(a), sin(a)) * uR; vec4 s = texture2D(uT, vUv + g), b = texture2D(uT, vUv - g); float l = lompat(s, b, d0), m = lompat(b, s, d0); if (l > 0.0) { n += s.g * l; dekat = min(dekat, s.r); } if (m > 0.0) { n += b.g * m; dekat = min(dekat, b.r); } }
          for (int i = 0; i < 4; i++) { float a = float(i) * 0.7853982 + 0.2; vec2 g = vec2(cos(a), sin(a)) * uR * 0.52; vec4 s = texture2D(uT, vUv + g), b = texture2D(uT, vUv - g); float l = lompat(s, b, d0), m = lompat(b, s, d0); if (l > 0.0) { n += 1.4 * l; dekat = min(dekat, s.r); } if (m > 0.0) { n += 1.4 * m; dekat = min(dekat, b.r); } }
          if (n < 0.01) discard; float a = smoothstep(0.6, 4.6, n) * 0.88 * (1.0 - smoothstep(uKabut.x, uKabut.y, dekat)); gl_FragColor = vec4(uTinta * a, a);
        }` });
    this.kaca = new Mesh(new PlaneGeometry(2, 2), m); this.kaca.frustumCulled = false; this.kaca.renderOrder = 2.5; this.buang.push(this.jarak, m, this.kaca.geometry);
  }
  /* ── Bayangan sela ── Dari jarak yang sudah digambar untuk garis tepi: tiap titik dilihat apakah ada yang menghalanginya ke arah matahari
     (merah), dan apakah ia terjepit di antara yang lebih dekat (hijau). Separuh ukuran layar, lalu diratakan tanpa menyeberangi pinggir benda. */
  hitungSela(kamera) {
    if (!this.tingkat && !this.cetakan) return; const { u } = this, P = kamera.projectionMatrix.elements, x = Math.max(8, Math.round(this.ukuran.x / 2)), y = Math.max(8, Math.round(this.ukuran.y / 2));
    if (!this.sela) {
      this.sela = [0, 1].map(() => new WebGLRenderTarget(8, 8, { type: HalfFloatType, depthBuffer: false })); u.uSela.value = this.sela[0].texture; this.buang.push(...this.sela);
      this.cariSela = layar({ uT: { value: this.jarak.texture }, uP: { value: new Vector4() }, uL: { value: new Vector3() }, uTengah: u.uTengah }, `uniform sampler2D uT; uniform vec4 uP; uniform vec3 uL; uniform float uTengah; varying vec2 vUv;
        vec2 keLayar(vec3 v) { return (v.xy * uP.xy / v.z - uP.zw) * 0.5 + 0.5; }
        void main() {
          vec4 c = texture2D(uT, vUv); if (c.a < 0.5) { gl_FragColor = vec4(0.0, 0.0, 900.0, 1.0); return; }
          float d = c.r + uTengah, acakS = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), halang = 0.0, sempit = 0.0; vec3 v = vec3((vUv * 2.0 - 1.0 + uP.zw) * d / uP.xy, d);
          for (int i = 0; i < 12; i++) { float t = 0.8 * (float(i) + acakS) / 12.0, s = float(i) * 2.399963 + acakS * 6.2831853; vec3 q = v + uL * t; q.xy += vec2(cos(s), sin(s)) * t * 0.24; vec4 j = texture2D(uT, keLayar(q)); float k = q.z - uTengah - j.r; if (j.a > 0.5) halang += smoothstep(0.03, 0.1, k) * step(k, 0.95) * (1.15 - t); }
          for (int i = 0; i < 6; i++) { float s = (float(i) + acakS) * 0.5235988, r = 0.12 + 0.34 * fract(float(i) * 0.618 + acakS); vec2 g = vec2(cos(s), sin(s)) * r * uP.xy / d * 0.5; vec4 a = texture2D(uT, vUv + g), b = texture2D(uT, vUv - g); float m = a.a > 0.5 ? c.r - a.r : 0.0, n = b.a > 0.5 ? c.r - b.r : 0.0; if (abs(m) > 1.1) m = 0.0; if (abs(n) > 1.1) n = 0.0; sempit += smoothstep(0.03, 0.42, m + n); }
          gl_FragColor = vec4(min(1.0, halang / 5.0), min(1.0, sempit / 4.0), c.r, 1.0);
        }`);
      this.rataSela = layar({ uT: { value: null }, uG: { value: new Vector2() } }, `uniform sampler2D uT; uniform vec2 uG; varying vec2 vUv;
        void main() { vec4 c = texture2D(uT, vUv); vec2 w = c.rg * 0.22; float n = 0.22; for (int i = 1; i < 5; i++) { float b = 0.2 - float(i) * 0.034; for (int k = -1; k < 2; k += 2) { vec4 s = texture2D(uT, vUv + uG * float(i * k)); float a = b * smoothstep(0.5, 0.1, abs(s.b - c.b)); w += s.rg * a; n += a; } } gl_FragColor = vec4(w / n, c.b, 1.0); }`); this.buang.push(this.cariSela, this.rataSela);
    }
    const [a, b] = this.sela, k = this.cariSela.uniforms, g = this.rataSela.uniforms; if (a.width !== x || a.height !== y) this.sela.forEach(t => t.setSize(x, y));
    k.uP.value.set(P[0], P[5], P[8], P[9]); k.uL.value.copy(this.m.position).normalize().transformDirection(kamera.matrixWorldInverse); k.uL.value.z *= -1;
    this.lukis(this.cariSela, a); g.uT.value = a.texture; g.uG.value.set(1.3 / x, 0); this.lukis(this.rataSela, b); g.uT.value = b.texture; g.uG.value.set(0, 1.3 / y); this.lukis(this.rataSela, a);
  }
  // Lembar pertama pijar: emasnya, tanda karakternya (alfa 0), dan kedalamannya, semua dari lembar jarak.
  salinJarak(kamera, ke) {
    const m = this.bahanJarak ||= (() => { const m = layar({ uT: { value: this.jarak.texture }, uG: { value: new Vector2() }, uZ: { value: new Vector3() }, uEmas: { value: new Color('#ffc531') } }, `uniform sampler2D uT; uniform vec2 uG; uniform vec3 uZ, uEmas; varying vec2 vUv;
      void main() { float e = 0.0, k = 0.0, d = -900.0; for (int i = 0; i < 4; i++) { vec4 s = texture2D(uT, vUv + vec2(i < 2 ? -uG.x : uG.x, i % 2 == 0 ? -uG.y : uG.y)); if (s.a < 0.5) { d = 900.0; continue; } e += s.b; k += step(0.99, s.g); d = max(d, s.r); }
        gl_FragColor = vec4(uEmas * e * 0.25, 1.0 - k * 0.25); float z = d + uZ.x + 0.06; gl_FragDepth = d > 800.0 ? 1.0 : clamp((uZ.y + uZ.z / z) * 0.5 + 0.5, 0.0, 1.0); }`, { depthTest: true, depthWrite: true, depthFunc: AlwaysDepth }); this.buang.push(m); return m; })(), P = kamera.projectionMatrix.elements;
    m.uniforms.uG.value.set(0.25 / ke.width, 0.25 / ke.height); m.uniforms.uZ.value.set(this.u.uTengah.value, -P[10], P[14]); this.lukis(m, ke);
  }
  // Tebal garisnya ikut besar bendanya di layar, tapi di papan yang jauh pun tetap kelihatan. `cetakan`: tebal garisnya waktu memotret gambar besar.
  gambarGaris(adegan, kamera) {
    if (!this.kaca) return; const { r, u, kaca } = this, { x: w, y: h } = this.ukuran, k = 1, a = Math.round(w * k), b = Math.round(h * k); if (this.jarak.width !== a || this.jarak.height !== b) this.jarak.setSize(a, b); if (kaca.parent !== adegan) adegan.add(kaca);
    const L = kamera.layers.mask, d = u.uTengah.value = kamera.position.length(), satu = h * kamera.projectionMatrix.elements[5] / (2 * d), dpr = r.getPixelRatio(), t = Math.max(1.25 * Math.max(1, dpr * 0.8), Math.min(this.cetakan ? 1e3 : 2.6 * dpr, satu * (this.cetakan || 0.034)));
    kaca.material.uniforms.uR.value.set(t / w, t / h); if (adegan.fog) kaca.material.uniforms.uKabut.value.set(adegan.fog.near - d * 0.4, adegan.fog.far - d * 0.9);
    kamera.layers.set(PADAT); kamera.layers.enable(ALAS); u.uCara.value = 3; r.setRenderTarget(this.jarak); r.clear(); r.render(adegan, kamera); kamera.layers.mask = L; u.uCara.value = 0; this.hitungSela(kamera);
  }

  /* ── Bahan ──
     `ukir`: bentuknya punya nomor ukiran sendiri (aUkir). `teduh`: bidang yang bayangannya sudah dihitung. `cetak`: tulisan di papan,
     yang juga memantulkan. `alas`: badan papan. `tepi`: kelipatan cahaya tepinya. `garis`: 0 sampai 1, setebal apa garis tepinya. `batas`: di mana terang berganti teduh. `akhir`: GLSL yang
     menambah cahaya di ujungnya. `cerah`: GLSL, 0 sampai 1, bagian yang selalu kena terang. `rupa`: nomor tekstur (monopoli-tekstur.js) untuk
     benda yang bahannya satu, sekuat `kuatRupa` (angka atau GLSL). */
  bahan({ ukir, teduh, cetak, alas, tepi = 1, garis = 0, batas = 0.1, awal, cerah = '', akhir = '', kunci = '', rupa, kuatRupa = 1, ...isi }) {
    const m = new MeshStandardMaterial(isi), u = this.u, berupa = ukir || rupa != null, kuatR = typeof kuatRupa === 'number' ? f(kuatRupa) : kuatRupa; m.userData.lapis = [cetak ? PIJAR : alas ? ALAS : PADAT];
    m.onBeforeCompile = (s) => {
      awal?.(s); Object.assign(s.uniforms, u, teduh?.uTeduh, cetak?.uPantulan);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDunia;${ukir ? ' attribute float aUkir; uniform float uJam; varying float vUkir;' : ''}${berupa ? ' varying vec3 vAsal, vArah;' : ''}`)
        // Daun dan kain bergoyang kena angin; makin tinggi makin jauh.
        .replace('#include <begin_vertex>', ukir ? '#include <begin_vertex>\nif ((aUkir > 2.5 && aUkir < 3.5) || (aUkir > 5.9 && aUkir < 6.1)) { float tG = clamp((position.y + 1.15) * 0.4, 0.15, 1.3), fG = uJam * 1.7 + position.x * 0.55 + position.z * 0.45; transformed += vec3(sin(fG) + 0.4 * sin(fG * 2.7 + position.y * 3.0), 0.35 * sin(fG * 1.9 + position.x * 5.0), cos(fG * 0.83)) * 0.055 * tG; }' : '#include <begin_vertex>')
        .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 dK = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ndK = instanceMatrix * dK;\n#endif\nvDunia = (modelMatrix * dK).xyz;${ukir ? ' vUkir = aUkir;' : ''}${berupa ? ' vAsal = position; vArah = normal;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'float cerahK = 1.0;\n#include <clipping_planes_fragment>').replace('#include <common>', `#include <common>
        uniform float uCara, uBidang, uTengah; uniform vec3 uTepi, uNada1, uNada2; uniform sampler2D uSela; uniform vec2 uLayar; uniform vec3 uPantulA, uPantulB; ${BACA_CAHAYA}
        // Warna turunan: warna yang sama, lebih jenuh.
        vec3 turunan(vec3 c) { float m = max(max(c.r, c.g), max(c.b, 0.001)), j = 1.0 - min(c.r, min(c.g, c.b)) / m; return m * pow(max(c / m, vec3(0.0001)), vec3(mix(1.12, 1.5, smoothstep(0.35, 0.75, j)))); }
        ${cetak ? BACA_PANTUL : 'varying vec3 vDunia;'} ${teduh ? 'uniform sampler2D uBayang;' : ''}
        ${cetak ? 'uniform float uPijarC;' : ''} ${ukir || cetak ? 'uniform float uJam;' : ''} ${ukir ? 'varying float vUkir;' : ''} ${berupa ? `uniform mat3 normalMatrix; varying vec3 vAsal, vArah; ${BACA_RUPA}` : ''}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${cetak ? `if (uCara > 1.5) {   // Logo dan garis emas di tengah papan ikut berpijar, naik turun pelan.
          vec4 g = texture2D(map, vMapUv); float n = smoothstep(0.3, 0.62, dot(g.rgb, vec3(0.2126, 0.7152, 0.0722))) * g.a * step(max(abs(vDunia.x), abs(vDunia.z)), 4.88); if (n < 0.02) discard;
          gl_FragColor = vec4(g.rgb * n * uPijarC * (0.3 + 0.07 * sin(uJam * 1.15 + vDunia.x * 0.5 - vDunia.z * 0.5)), 1.0); return; }` : `if (uCara > 2.5) { gl_FragColor = vec4(1.0 / gl_FragCoord.w - uTengah, ${f(garis)}, ${ukir && !alas ? 'vUkir > 4.5 && vUkir < 5.5 ? 0.5 + 0.3 * pow(0.5 + 0.5 * sin((vDunia.x - vDunia.z) * 0.8 + vDunia.y * 1.4 - uJam * 1.5), 4.0) : 0.0' : '0.0'}, 1.0); return; } if (uCara > 1.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, ${garis === 1 ? '0.0' : '1.0'}); return; }`}`);
      // Kaca dan emas lebih licin daripada tembok.
      if (ukir) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vUkir > 4.5 && vUkir < 5.5) roughnessFactor = 0.26; else if (vUkir > 3.5 && vUkir < 4.5) roughnessFactor = 0.12;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vUkir > 4.5 && vUkir < 5.5) metalnessFactor = 0.35;');
      if (berupa) s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float nomorR = ${ukir ? 'vUkir' : f(rupa)}, kuatR = ${kuatR}; if (nomorR > -0.5) { bacaRupa(vAsal, vArah, nomorR); diffuseColor.rgb *= warnaRupa(rupaK.w, kuatR); }`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        if (nomorR > -0.5) { vec2 nU = rupaK.xy * 2.0 - 1.0; normal = normalize(normal + (normalMatrix * tU * nU.x + normalMatrix * bU * nU.y) * (nomorR < 0.5 ? 0.55 : 0.85) * kuatR); }`);
      if (teduh) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        { cerahK = smoothstep(0.04, 0.96, texture2D(uBayang, vDunia.xz / ${f(teduh.jangkau * 2)} + 0.5).r); float cerah = 1.0; reflectedLight.directDiffuse *= cerah; reflectedLight.directSpecular *= cerah; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        // Bidang datar yang menghadap kamera tidak kena, jadi yang bercahaya hanya pinggiran yang melengkung.
        float tepiK = smoothstep(0.68, 0.74, 1.0 - saturate(dot(nonPerturbedNormal, normalize(vViewPosition)))) * 0.22;
        // Karakternya selalu sedikit lebih terang dan hangat daripada kotanya, juga di map malam.
        // Dua nada: kena dari arah mukanya terhadap matahari, bayangan benda lain, dan bayangan selanya. Di peralihannya warna turunannya
        // paling kuat, seperti cahaya yang merembes di pinggir bayangan.
        { vec3 L = directionalLights[0].direction; float rata = dot(nonPerturbedNormal, L), timbulK = dot(normal, L), sinar = mix(1.0, dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(material.diffuseColor * directionalLights[0].color, vec3(0.3183099)) * max(timbulK, 0.04)), smoothstep(0.04, 0.16, timbulK)), kena = smoothstep(${garis === 1 ? f(batas - 0.12) : f(batas - 0.1)}, ${garis === 1 ? f(batas + 0.62) : f(batas + 0.27)}, rata) * smoothstep(0.04, 0.92, sinar) * cerahK;${cerah ? ` kena = max(kena, ${cerah});` : ''}
          vec2 selaK = vec2(0.0); ${cetak ? '' : `if (uCara < 0.5) selaK = texture2D(uSela, gl_FragCoord.xy / uLayar).rg${cerah ? ` * (1.0 - 0.7 * ${cerah})` : ''};`} kena *= 1.0 - selaK.x * 0.9;
          vec3 nD = inverseTransformDirection(normal, viewMatrix); float awanK = uAwan.x > 0.0 ? awan(jatuh(vDunia)) : 0.0; kena *= 1.0 - uAwan.x * (1.0 - awanK) * ${cetak || teduh || garis === 1 ? '0.5' : '1.0'};
          vec3 wK = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 1.1));
          vec3 wT = turunan(wK), n2 = mix(uNada2, vec3(dot(uNada2, vec3(0.3333))), 0.35) * 1.16, terangK = wK * uNada1, teduhK = wT * n2; ${garis === 1 ? 'terangK = mix(terangK, wK * vec3(1.0, 0.95, 0.88), 0.4); teduhK = mix(teduhK, wT * vec3(0.5, 0.44, 0.46), 0.55);' : ''}
          teduhK *= mix(uPantulB, uPantulA, nD.y * 0.5 + 0.5); terangK *= 1.0 + vec3(0.3, 0.23, 0.12) * uAwan.x * awanK;
          vec3 warnaK = mix(teduhK, terangK, kena); warnaK = mix(warnaK, wT * uNada1, kena * (1.0 - kena) * 1.5); warnaK *= mix(vec3(1.0), turunan(max(wK, vec3(0.02))) / max(max(wK.r, wK.g), max(wK.b, 0.02)) * 0.45 + 0.27, selaK.y * ${garis === 1 ? '0.85' : '0.62'});
          outgoingLight = warnaK * (1.0 + clamp(timbulK - rata, -0.4, 0.4) * 0.32) + (reflectedLight.directSpecular + reflectedLight.indirectSpecular) * ${ukir ? '(vUkir > 3.5 && vUkir < 5.5 ? 0.55 : 0.0)' : cetak ? '0.12' : '0.0'} + totalEmissiveRadiance;
          outgoingLight += wK * sinarDekat(vDunia, nD) * ${garis === 1 ? '0.45' : '1.0'};
          // Kilap matahari di yang melengkung: kubah, mobil, dadu.
          outgoingLight += uNada1 * pow(max(0.0, dot(normal, normalize(L + normalize(vViewPosition)))), 36.0) * kena * ${garis === 1 ? '0.05' : cetak ? '0.0' : ukir ? '(vUkir > 11.5 ? 0.3 : 0.13)' : '0.1'}; }
        outgoingLight += uTepi * ${f(tepi)} * tepiK * (0.3 + diffuseColor.rgb);
        ${akhir}
        #include <opaque_fragment>
        ${cetak ? `{ vec4 c = bacaPantul(vDunia, (normal.xy - nonPerturbedNormal.xy) * 0.02) * mix(1.0, 0.4, diffuseColor.a); float a = c.a + gl_FragColor.a * (1.0 - c.a); gl_FragColor = vec4((c.rgb + gl_FragColor.rgb * gl_FragColor.a * (1.0 - c.a)) / max(a, 1e-4), a); }`
          : `if (uCara > 0.5) { float a = exp(-max(vDunia.y - uBidang, 0.0) * 0.42); gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`}`);
    };
    m.customProgramCacheKey = () => `kilau-${!!ukir}-${teduh ? teduh.jangkau : 0}-${!!cetak}-${tepi}-${garis}-${batas}-${rupa ?? ''}-${berupa ? kuatR : ''}-${kunci}`; return m;
  }
  // Jendela dan lampu yang menyala.
  bahanNyala({ awal, kunci = '', ...isi }) {
    const m = new MeshBasicMaterial(isi); m.userData.lapis = [PADAT, PIJAR];
    m.onBeforeCompile = (s) => {
      awal?.(s); Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDunia;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 dK = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ndK = instanceMatrix * dK;\n#endif\nvDunia = (modelMatrix * dK).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCara, uBidang, uTengah; varying vec3 vDunia;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uCara > 2.5) { gl_FragColor = vec4(1.0 / gl_FragCoord.w - uTengah, 0.0, 0.0, 1.0); return; }').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (uCara > 0.5 && uCara < 1.5) { float a = exp(-max(vDunia.y - uBidang, 0.0) * 0.42); gl_FragColor = vec4(gl_FragColor.rgb * a * 1.6, a); }');
    };
    m.customProgramCacheKey = () => `kilau-nyala${kunci}`; return m;
  }

  /* ── Bidang ── Lantai atau muka papan setinggi `y`, selebar `jangkau` × 2: tempat bayangan dan pantulannya.
     `licin`: sekuat apa pantulannya. `perlu`: tingkat terendah yang masih memantulkannya. */
  buatBidang({ y, jangkau, px, licin, perlu = 1 }) {
    const kanvas = () => { const t = new WebGLRenderTarget(px, px, { depthBuffer: false }); this.buang.push(t); return t; }, b = { y, jangkau, licin, perlu, kasar: kanvas(), teduh: kanvas() };
    b.pantul = new WebGLRenderTarget(8, 8, { colorSpace: SRGBColorSpace }); b.kamera = new PerspectiveCamera(); this.buang.push(b.pantul);
    b.uTeduh = { uBayang: { value: b.teduh.texture } }; b.uPantulan = { uPantul: { value: b.pantul.texture }, uCermin: { value: new Matrix4() }, uHalus: { value: new Vector2() }, uLicin: { value: 0 } };
    this.bidang.push(b); return b;
  }
  // Lantai yang warnanya dari halamannya: isinya hanya bayangan dan pantulan.
  bahanLantai(b, { warna, pekat }) {
    const m = new ShaderMaterial({ ...MENIMPA, depthWrite: false, toneMapped: false, uniforms: { ...this.u, ...b.uTeduh, ...b.uPantulan, uWarna: { value: new Color(warna).convertLinearToSRGB() }, uPinggir: { value: pinggiran(warna) }, uPekat: { value: pekat } },
      vertexShader: 'varying vec3 vDunia; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vDunia = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `uniform sampler2D uBayang; uniform vec3 uWarna, uPinggir; uniform float uPekat; ${BACA_PANTUL} ${BACA_CAHAYA}
        void main() {
          vec2 k = vDunia.xz / ${f(b.jangkau * 2)} + 0.5; vec2 luar = step(vec2(0.0), k) * step(k, vec2(1.0));
          float g = smoothstep(0.03, 0.97, 1.0 - texture2D(uBayang, k).r) * luar.x * luar.y, awanK = uAwan.x > 0.0 ? 1.0 - awan(jatuh(vDunia)) : 0.0, a = max(g, awanK * uAwan.x * 0.62) * uPekat; vec3 wB = mix(uPinggir, uWarna, smoothstep(0.15, 0.85, g)); vec4 c = bacaPantul(vDunia, vec2(0.0));
          vec3 w = c.a > 0.001 ? sRGBTransferOETF(vec4(c.rgb / c.a, 1.0)).rgb * c.a : vec3(0.0);
          vec3 dekatK = sinarDekat(vDunia, vec3(0.0, 1.0, 0.0)) * 0.34 + vec3(0.075, 0.06, 0.028) * uAwan.x * (1.0 - awanK) * (1.0 - g);
          gl_FragColor = vec4(w * (1.0 - a * 0.6) + wB * a * (1.0 - c.a * 0.4) + dekatK, c.a + a * (1.0 - c.a));
        }` });
    this.buang.push(m); return m;
  }
  // Tinggi-rendah cetakan papan dari gambarnya sendiri: tinta tua masuk ke dalam, ikon putih timbul.
  timbul(map, px, kuat = 1) {
    const t = new WebGLRenderTarget(px, px, { depthBuffer: false, generateMipmaps: true, minFilter: LinearMipmapLinearFilter, anisotropy: 4 }), b = layar({ uT: { value: map }, uPx: { value: 1 / px }, uKuat: { value: kuat } }, `uniform sampler2D uT; uniform float uPx, uKuat; varying vec2 vUv;
      float h(vec2 g) { vec4 c = texture2D(uT, vUv + g * uPx); return mix(0.8, sqrt(dot(c.rgb, vec3(0.2126, 0.7152, 0.0722))), c.a); }
      void main() { vec2 d = vec2(h(vec2(-1.0, 0.0)) - h(vec2(1.0, 0.0)), h(vec2(0.0, -1.0)) - h(vec2(0.0, 1.0))) + 0.5 * vec2(h(vec2(-2.0, 0.0)) - h(vec2(2.0, 0.0)), h(vec2(0.0, -2.0)) - h(vec2(0.0, 2.0))); gl_FragColor = vec4(normalize(vec3(d * uKuat, 1.0)) * 0.5 + 0.5, 1.0); }`);
    this.lukis(b, t); b.dispose(); this.buang.push(t); return t.texture;
  }

  lukis(bahan, ke) { this.quad.material = bahan; this.r.setRenderTarget(ke); this.quad.render(this.r); }

  /* Bayangan lembut di satu bidang. Dicari dulu sejauh apa benda yang menutupi mataharinya, lalu pinggirannya dilebarkan menurut jarak itu. */
  hitungTeduh(b, titik) {
    const s = this.m.shadow, k = this.bahanTeduh ||= (() => {
      const m = layar({ uPeta: { value: null }, uMatriks: { value: new Matrix4() }, uIsi: { value: new Vector3() }, uSatuan: { value: new Vector2() } }, `uniform highp sampler2DShadow uPeta; uniform mat4 uMatriks; uniform vec3 uIsi; uniform vec2 uSatuan; varying vec2 vUv;
        vec2 sebar(int i, float n, float p) { float r = sqrt((float(i) + 0.5) / n), a = float(i) * 2.3999632 + p; return vec2(cos(a), sin(a)) * r; }
        void main() {
          vec4 q = uMatriks * vec4((vUv.x - 0.5) * uIsi.x * 2.0, uIsi.y + 0.03, (vUv.y - 0.5) * uIsi.x * 2.0, 1.0); vec3 p = q.xyz / q.w; p.z -= 0.0004;
          float phi = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), n0 = 0.0, n1 = 0.0, n2 = 0.0, n3 = 0.0;
          for (int i = 0; i < 16; i++) { vec2 g = p.xy + sebar(i, 16.0, phi) * uSatuan.x * 0.62; n0 += 1.0 - texture(uPeta, vec3(g, p.z)); n1 += 1.0 - texture(uPeta, vec3(g, p.z - uSatuan.y * 0.6)); n2 += 1.0 - texture(uPeta, vec3(g, p.z - uSatuan.y * 1.8)); n3 += 1.0 - texture(uPeta, vec3(g, p.z - uSatuan.y * 4.0)); }
          float terang = 1.0;
          if (n0 > 0.02) {
            float jauh = (0.3 * (n0 - n1) + 1.2 * (n1 - n2) + 2.9 * (n2 - n3) + 5.6 * n3) / n0, lebar = clamp(jauh * 0.17, 0.07, 0.95) * uSatuan.x; terang = 0.0;
            for (int i = 0; i < ${titik}; i++) terang += texture(uPeta, vec3(p.xy + sebar(i, ${titik}.0, phi) * lebar, p.z)); terang /= ${titik}.0;
          }
          gl_FragColor = vec4(vec3(terang), 1.0);
        }`); this.buang.push(m); return m;
    })(), h = this.bahanRata ||= (() => { const m = layar({ uT: { value: null }, uPx: { value: 0 } }, 'uniform sampler2D uT; uniform float uPx; varying vec2 vUv; void main() { float w = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) w += texture2D(uT, vUv + vec2(float(x), float(y)) * uPx * 1.35).r * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0); gl_FragColor = vec4(vec3(w / 16.0), 1.0); }'); this.buang.push(m); return m; })();
    const u = k.uniforms; u.uPeta.value = s.map.depthTexture; u.uMatriks.value.copy(s.matrix); u.uIsi.value.set(b.jangkau, b.y, 0); u.uSatuan.value.set(1 / (this.jangkau * 2), 1 / (s.camera.far - s.camera.near));
    this.lukis(k, b.kasar); h.uniforms.uT.value = b.kasar.texture; h.uniforms.uPx.value = 1 / b.kasar.width; this.lukis(h, b.teduh);
  }

  // Kamera di balik bidang `b`, dan letak pantulannya di layar.
  cerminkan(b, kamera) {
    const c = b.kamera, p = this.v ||= [new Vector3(), new Vector3(), new Vector3()]; kamera.updateMatrixWorld(); p[0].setFromMatrixPosition(kamera.matrixWorld); kamera.getWorldDirection(p[1]).add(p[0]); p[2].set(0, 1, 0).transformDirection(kamera.matrixWorld);
    c.position.set(p[0].x, 2 * b.y - p[0].y, p[0].z); c.up.set(p[2].x, -p[2].y, p[2].z); c.lookAt(p[1].x, 2 * b.y - p[1].y, p[1].z); c.updateMatrixWorld(); c.matrixWorldInverse.copy(c.matrixWorld).invert();
    // Gambar cerminnya terbalik kiri-kanan, jadi geseran mendatarnya ikut dibalik.
    c.projectionMatrix.copy(kamera.projectionMatrix); c.projectionMatrix.elements[8] *= -1; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.layers.set(PADAT); if (b.y < 0) c.layers.enable(ALAS);
    b.uPantulan.uCermin.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse);
  }

  sesuaikan(w, h) {
    const t = this.tingkat, kunci = `${w}x${h}x${t}`; if (kunci === this.kunci) return; this.kunci = kunci;
    const k = t > 1 ? 0.5 : 0.36; for (const b of this.bidang) { const hidup = t >= b.perlu; b.uPantulan.uLicin.value = hidup ? b.licin : 0; if (hidup) { const x = Math.round(w * k), y = Math.round(h * k); b.pantul.setSize(x, y); b.uPantulan.uHalus.value.set(1.1 / x, 1.1 / y); } }
    this.pendar?.forEach(x => x.dispose()); this.pendar = null; this.salinan?.dispose(); this.salinan = null; if (!t) return;
    this.uP.uG.value = this.salinan = new FramebufferTexture(w, h); this.salinan.minFilter = this.salinan.magFilter = LinearFilter; this.uP.uTitik.value.set(1 / w, 1 / h);
    // Lembar pertama memakai kedalaman supaya lampu di balik bangunan tidak ikut berpijar.
    let x = Math.round(w / (t > 1 ? 2 : 3)), y = Math.round(h / (t > 1 ? 2 : 3)); this.pendar = []; for (let i = 0; i < 6 && x > 7 && y > 7; i++) { this.pendar.push(new WebGLRenderTarget(x, y, { type: this.halus, depthBuffer: !i })); x = x >> 1; y = y >> 1; }
  }

  // `urut`: nomor gambar di permainan yang berjalan. Pantulannya digambar selang-seling, satu bidang tiap gambar; matriksnya ikut tersimpan, jadi tetap pas.
  gambar(adegan, kamera, titik = 48, urut = 0) {
    const { r, u } = this; r.getDrawingBufferSize(this.ukuran); this.sesuaikan(this.ukuran.x, this.ukuran.y);
    r.setClearColor(0, 0); u.uAwan.value.y = u.uJam.value;
    if (r.shadowMap.needsUpdate || r.shadowMap.autoUpdate || !this.sudah) {
      this.sudah = true; r.setRenderTarget(this.bidang[0].kasar); r.render(adegan, this.kosong); this.bidang.forEach(b => this.hitungTeduh(b, titik));   // tidak menggambar apa-apa, hanya memperbarui peta bayangannya
    }
    const otomatis = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const aktif = this.bidang.filter(b => this.tingkat >= b.perlu); for (const [i, b] of aktif.entries()) { if (urut > 2 && i !== urut % 2) continue; this.cerminkan(b, kamera); u.uCara.value = 1; u.uBidang.value = b.y; r.setRenderTarget(b.pantul); r.clear(); r.render(adegan, b.kamera); }
    this.gambarGaris(adegan, kamera); u.uCara.value = 0; r.setRenderTarget(null); r.render(adegan, kamera);
    if (this.pendar?.length > 1) {
      if (this.berkas) this.uP.uBerkas.value = this.berkas.hitung(kamera);
      const L = kamera.layers.mask, P = this.pendar, uP = this.uP; u.uCara.value = 2; r.setRenderTarget(P[0]); r.setClearColor(0, 1); r.clear(); r.setClearColor(0, 0); uP.uTopeng.value = P[0].texture; const bersih = r.autoClear;
      // Yang menutupi, karakternya, dan emasnya dibaca dari lembar jarak, jadi kotanya tidak perlu digambar sekali lagi.
      kamera.layers.set(PIJAR); if (this.kaca) { r.autoClear = false; this.salinJarak(kamera, P[0]); } else kamera.layers.enable(PADAT);
      r.render(adegan, kamera); r.autoClear = bersih; kamera.layers.mask = L; u.uCara.value = 0;
      const pakai = (t) => { uP.uT.value = t.texture; uP.uPx.value.set(0.5 / t.width, 0.5 / t.height); };
      for (let i = 1; i < P.length; i++) { pakai(P[i - 1]); this.lukis(this.turun, P[i]); }
      r.autoClear = false; for (let i = P.length - 1; i > 1; i--) { pakai(P[i]); this.lukis(this.naik, P[i - 1]); }
      // Gambar yang sudah jadi disalin dulu, lalu ditulis ulang dengan pijar, cahaya di udara, dan olahan warnanya.
      r.setRenderTarget(null); r.copyFramebufferToTexture(this.salinan); pakai(P[1]); this.lukis(this.tempel, null); r.autoClear = bersih;
    }
    r.shadowMap.autoUpdate = otomatis;
  }
  dispose() { this.buang.forEach(x => x.dispose()); this.pendar?.forEach(x => x.dispose()); this.salinan?.dispose(); }
}
