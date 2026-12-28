/* Tampilan bahan dan cahaya dunia 3D Talqeeh Boardgame, dipakai papannya (monopoli-3d.js) dan panggung lobinya (monopoli-pentas.js).
   - Gaya kartun: tiap benda bernada dua (terang dan teduh, batasnya tegas) dan bergaris tepi gelap.
   - Ukiran (normal map): balok batu, serat kayu, urat daun, dan plester, dipasang menurut warna bendanya (UKIR di monopoli-mainan.js);
     cetakan di papannya ikut timbul.
   - Bayangan: di lantai dan papan dihitung sekali tiap kota berubah, tajam di kaki benda dan makin lembut makin jauh.
   - Pantulan: dunianya digambar sekali lagi dari balik bidangnya, memudar menurut tingginya.
   - Cahaya tepi (fresnel) di pinggir benda yang melengkung.
   - Garis tepi: jarak tiap benda dari kamera digambar dulu, lalu garisnya ditarik di mana jaraknya melompat.
   - Pijar (bloom): hanya dari benda yang memang menyala, jadi warna krem dan hijau di sekitarnya tetap bersih.
   `tingkat` 2: lengkap. 1: pantulan di papan saja, lebih kecil. 0: tanpa pantulan dan pijar, untuk perangkat yang tersendat. */
import { AddEquation, CustomBlending, Color, DataArrayTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, NearestFilter, MeshStandardMaterial, NoBlending, OneFactor, OneMinusSrcAlphaFactor, PerspectiveCamera, PlaneGeometry, RepeatWrapping, RGBAFormat, SRGBColorSpace, ShaderMaterial, UnsignedByteType, Vector2, Vector3, WebGLRenderTarget } from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';

export const PADAT = 1;
const PIJAR = 2, ALAS = 3, KOSONG = 31;   // lapis: benda yang ikut terpantul, yang berpijar, badan papan (hanya terpantul di lantai), dan yang tidak berisi apa-apa
const f = (x) => x.toFixed(4);
// Tandai benda (dan isinya) menurut bahannya, supaya ikut digambar di pantulan dan pijar.
export const lapis = (o, pijar) => { o.traverse(c => { const l = c.material?.userData.lapis; l?.forEach(x => c.layers.enable(x)); if (pijar) c.layers.enable(PIJAR); }); return o; };

/* ── Ukiran ── Empat gambar tinggi-rendah yang bisa disambung terus: 0 plester, 1 balok batu, 2 serat kayu, 3 urat daun. */
const N = 256;
const ukiran = () => {
  const acak = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, lembut = (t) => t * t * (3 - 2 * t);
  // Bisikan yang berulang tiap `p` kotak.
  const bisik = (x, y, p, q = p) => { const i = Math.floor(x), j = Math.floor(y), u = lembut(x - i), v = lembut(y - j), a = (m, n) => acak(((m % p) + p) % p, ((n % q) + q) % q + p * 7); return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v; };
  const TINGGI = [
    (x, y) => bisik(x * 14, y * 14, 14) * 0.5 + bisik(x * 40, y * 40, 40) * 0.22,
    (x, y) => { const b = Math.floor(y * 4), u = (x * 2 + (b % 2) * 0.5 + 2) % 2, k = Math.floor(u), dx = Math.min(u - k, 1 - u + k) * 0.5, dy = Math.min(y * 4 - b, 1 - y * 4 + b) * 0.25; return lembut(Math.min(1, Math.min(dx, dy) / 0.026)) * 3.4 + acak(k, b) * 0.5 + bisik(x * 22, y * 22, 22) * 0.6; },
    (x, y) => { const g = y * 9 + bisik(x * 3, y * 5, 3, 5) * 1.6; return Math.abs(Math.sin(g * Math.PI)) ** 0.6 * 1.5 + bisik(x * 6, y * 60, 6, 60) * 0.5; },
    (x, y) => { const g = (x * 6 + Math.abs(y - 0.5) * 3) % 1; return lembut(Math.min(1, Math.min(g, 1 - g) * 5)) * 0.9 + Math.min(1, Math.abs(y - 0.5) * 22) * 0.9; },
  ];
  const d = new Uint8Array(N * N * 4 * TINGGI.length), h = new Float32Array(N * N);
  TINGGI.forEach((tinggi, l) => {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) h[y * N + x] = tinggi(x / N, y / N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], q = 1 / Math.hypot(dx, dy, 1), i = (l * N * N + y * N + x) * 4;
      d[i] = (0.5 - dx * q * 0.5) * 255; d[i + 1] = (0.5 - dy * q * 0.5) * 255; d[i + 2] = (0.5 + q * 0.5) * 255; d[i + 3] = 255;
    }
  });
  const t = new DataArrayTexture(d, N, N, TINGGI.length); t.format = RGBAFormat; t.type = UnsignedByteType; t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
};

const LAYAR = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const layar = (uniforms, fragmentShader, lain) => new ShaderMaterial({ uniforms, vertexShader: LAYAR, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending, toneMapped: false, ...lain });
const MENIMPA = { transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor };
// Pantulan di titik `p`, digeser `geser`, dilembutkan lima titik. Warnanya sudah dikali kepekatannya.
const BACA_PANTUL = `uniform sampler2D uPantul; uniform mat4 uCermin; uniform vec2 uHalus; uniform float uLicin; varying vec3 vDunia;
  vec4 bacaPantul(vec3 p, vec2 geser) {
    if (uLicin <= 0.0) return vec4(0.0);
    vec4 q = uCermin * vec4(p, 1.0); vec2 k = q.xy / q.w + geser; vec4 w = texture2D(uPantul, k) * 0.32;
    w += (texture2D(uPantul, k + uHalus) + texture2D(uPantul, k - uHalus) + texture2D(uPantul, k + vec2(uHalus.x, -uHalus.y)) + texture2D(uPantul, k + vec2(-uHalus.x, uHalus.y))) * 0.17;
    return w * uLicin;
  }`;

export class Kilau {
  /* `matahari`: lampu yang membuat bayangannya. `jangkau`: setengah lebar daerah berbayangan. `tepi`: [warna, kuat] cahaya tepi.
     `pijar`: seterang apa pijarnya. `kartun`: { terang, teduh }, warna kedua nadanya. `tinta`: warna garis tepinya. */
  constructor(r, { matahari, jangkau, tingkat = 2, tepi, pijar = 1, kartun = {}, tinta = '#06231a' }) {
    this.r = r; this.m = matahari; this.jangkau = jangkau; this.tingkat = tingkat; this.buang = []; this.bidang = []; this.ukuran = new Vector2();
    matahari.shadow.camera.layers.enable(PADAT); this.kosong = new PerspectiveCamera(); this.kosong.layers.set(KOSONG);
    const t = ukiran(); this.buang.push(t);
    this.u = { uCara: { value: 0 }, uBidang: { value: 0 }, uUkir: { value: t }, uJam: { value: 0 }, uTepi: { value: new Color(tepi[0]).multiplyScalar(tepi[1]) }, uTengah: { value: 0 }, uNada1: { value: new Color(kartun.terang || '#ffffff').multiplyScalar(kartun.kuat || 1) }, uNada2: { value: new Color(kartun.teduh || '#a9bcc4') } };
    this.halus = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? HalfFloatType : UnsignedByteType;
    this.quad = new FullScreenQuad(); this.buang.push(this.quad);
    this.uP = { uT: { value: null }, uPx: { value: new Vector2() }, uKuat: { value: pijar }, uTopeng: { value: null } };
    // Dikecilkan bertahap lalu dibesarkan lagi, jadi pendarnya lebar tapi murah.
    this.turun = layar(this.uP, 'uniform sampler2D uT; uniform vec2 uPx; varying vec2 vUv; void main() { vec3 w = texture2D(uT, vUv).rgb * 4.0; w += texture2D(uT, vUv + uPx).rgb + texture2D(uT, vUv - uPx).rgb + texture2D(uT, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(uT, vUv + vec2(-uPx.x, uPx.y)).rgb; gl_FragColor = vec4(w / 8.0, 1.0); }');
    const NAIK = 'uniform sampler2D uT; uniform vec2 uPx; uniform float uKuat; varying vec2 vUv; vec3 naik() { vec2 p = uPx; return (texture2D(uT, vUv + vec2(-p.x * 2.0, 0.0)).rgb + texture2D(uT, vUv + vec2(p.x * 2.0, 0.0)).rgb + texture2D(uT, vUv + vec2(0.0, p.y * 2.0)).rgb + texture2D(uT, vUv - vec2(0.0, p.y * 2.0)).rgb + (texture2D(uT, vUv + p).rgb + texture2D(uT, vUv - p).rgb + texture2D(uT, vUv + vec2(p.x, -p.y)).rgb + texture2D(uT, vUv + vec2(-p.x, p.y)).rgb) * 2.0) / 12.0; }';
    this.naik = layar(this.uP, `${NAIK} void main() { gl_FragColor = vec4(naik() * 0.85, 1.0); }`, { transparent: true, blending: CustomBlending, blendEquation: AddEquation, blendSrc: OneFactor, blendDst: OneFactor });
    // Terangnya sekaligus jadi kepekatannya, jadi di atas halaman yang terang pun warnanya tidak jadi putih. Di badan karakternya (alfa 0
    // di lembar pertama) pendarnya ditipiskan, jadi yang menyala sekelilingnya dan wajahnya tetap jelas.
    this.tempel = layar(this.uP, `${NAIK} uniform sampler2D uTopeng; void main() { vec3 w = naik() * uKuat * mix(0.2, 1.0, texture2D(uTopeng, vUv).a); w = 1.0 - exp(-w); w = max(vec3(0.0), w + (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0); gl_FragColor = vec4(w, max(w.r, max(w.g, w.b))); }`, MENIMPA);
    this.buang.push(this.turun, this.naik, this.tempel); if (this.halus === HalfFloatType) this.siapkanGaris(tinta);
  }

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
          for (int i = 0; i < 16; i++) { float a = float(i) * 0.3926991; vec2 g = vec2(cos(a), sin(a)) * uR; vec4 s = texture2D(uT, vUv + g); float l = lompat(s, texture2D(uT, vUv - g), d0); if (l > 0.0) { n += s.g * l; dekat = min(dekat, s.r); } }
          for (int i = 0; i < 8; i++) { float a = float(i) * 0.7853982 + 0.2; vec2 g = vec2(cos(a), sin(a)) * uR * 0.52; vec4 s = texture2D(uT, vUv + g); float l = lompat(s, texture2D(uT, vUv - g), d0); if (l > 0.0) { n += 1.4 * l; dekat = min(dekat, s.r); } }
          if (n < 0.01) discard; float a = smoothstep(0.6, 4.6, n) * 0.88 * (1.0 - smoothstep(uKabut.x, uKabut.y, dekat)); gl_FragColor = vec4(uTinta * a, a);
        }` });
    this.kaca = new Mesh(new PlaneGeometry(2, 2), m); this.kaca.frustumCulled = false; this.kaca.renderOrder = 2.5; this.buang.push(this.jarak, m, this.kaca.geometry);
  }
  // Tebal garisnya ikut besar bendanya di layar, tapi di papan yang jauh pun tetap kelihatan. `cetakan`: tebal garisnya waktu memotret gambar besar.
  gambarGaris(adegan, kamera) {
    if (!this.kaca) return; const { r, u, kaca } = this, { x: w, y: h } = this.ukuran, k = this.tingkat || this.cetakan ? 1 : 0.7, a = Math.round(w * k), b = Math.round(h * k); if (this.jarak.width !== a || this.jarak.height !== b) this.jarak.setSize(a, b); if (kaca.parent !== adegan) adegan.add(kaca);
    const L = kamera.layers.mask, d = u.uTengah.value = kamera.position.length(), satu = h * kamera.projectionMatrix.elements[5] / (2 * d), dpr = r.getPixelRatio(), t = Math.max(1.25 * Math.max(1, dpr * 0.8), Math.min(this.cetakan ? 1e3 : 2.6 * dpr, satu * (this.cetakan || 0.034)));
    kaca.material.uniforms.uR.value.set(t / w, t / h); if (adegan.fog) kaca.material.uniforms.uKabut.value.set(adegan.fog.near - d * 0.4, adegan.fog.far - d * 0.9);
    kamera.layers.set(PADAT); kamera.layers.enable(ALAS); u.uCara.value = 3; r.setRenderTarget(this.jarak); r.clear(); r.render(adegan, kamera); kamera.layers.mask = L; u.uCara.value = 0;
  }

  /* ── Bahan ──
     `ukir`: bentuknya punya nomor ukiran sendiri (aUkir). `teduh`: bidang yang bayangannya sudah dihitung. `cetak`: tulisan di papan,
     yang juga memantulkan. `alas`: badan papan. `tepi`: kelipatan cahaya tepinya. `garis`: 0 sampai 1, setebal apa garis tepinya. `batas`: di mana terang berganti teduh. `akhir`: GLSL yang
     menambah cahaya di ujungnya. `cerah`: GLSL, 0 sampai 1, bagian yang selalu kena terang. */
  bahan({ ukir, teduh, cetak, alas, tepi = 1, garis = 0, batas = 0.1, awal, cerah = '', akhir = '', kunci = '', ...isi }) {
    const m = new MeshStandardMaterial(isi), u = this.u; if (!cetak) m.userData.lapis = [alas ? ALAS : PADAT];
    m.onBeforeCompile = (s) => {
      awal?.(s); Object.assign(s.uniforms, u, teduh?.uTeduh, cetak?.uPantulan);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vDunia;${ukir ? ' attribute float aUkir; uniform float uJam; varying float vUkir; varying vec3 vAsal, vArah;' : ''}`)
        // Daun dan kain bergoyang kena angin; makin tinggi makin jauh.
        .replace('#include <begin_vertex>', ukir ? '#include <begin_vertex>\nif (aUkir > 2.5 && aUkir < 3.5) { float tG = clamp((position.y + 1.15) * 0.4, 0.15, 1.3), fG = uJam * 1.7 + position.x * 0.55 + position.z * 0.45; transformed += vec3(sin(fG) + 0.4 * sin(fG * 2.7 + position.y * 3.0), 0.35 * sin(fG * 1.9 + position.x * 5.0), cos(fG * 0.83)) * 0.055 * tG; }' : '#include <begin_vertex>')
        .replace('#include <project_vertex>', `#include <project_vertex>\nvec4 dK = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ndK = instanceMatrix * dK;\n#endif\nvDunia = (modelMatrix * dK).xyz;${ukir ? ' vUkir = aUkir; vAsal = position; vArah = normal;' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <clipping_planes_fragment>', 'float cerahK = 1.0;\n#include <clipping_planes_fragment>').replace('#include <common>', `#include <common>
        uniform float uCara, uBidang, uTengah; uniform vec3 uTepi, uNada1, uNada2; ${cetak ? BACA_PANTUL : 'varying vec3 vDunia;'} ${teduh ? 'uniform sampler2D uBayang;' : ''}
        ${ukir ? 'uniform mediump sampler2DArray uUkir; uniform mat3 normalMatrix; varying float vUkir; varying vec3 vAsal, vArah;' : ''}`)
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        ${cetak ? '' : `if (uCara > 2.5) { gl_FragColor = vec4(1.0 / gl_FragCoord.w - uTengah, ${f(garis)}, 0.0, 1.0); return; } if (uCara > 1.5) { gl_FragColor = vec4(${ukir ? 'vUkir > 4.5 ? vColor.rgb * 0.55 : vec3(0.0)' : 'vec3(0.0)'}, ${garis === 1 ? '0.0' : '1.0'}); return; }`}`);
      // Kaca dan emas lebih licin daripada tembok; emas (5) dan kaca (4) tidak berukir.
      if (ukir) s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif (vUkir > 4.5) roughnessFactor = 0.26; else if (vUkir > 3.5) roughnessFactor = 0.12;')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vUkir > 4.5) metalnessFactor = 0.35;')
        .replace('#include <normal_fragment_maps>', `if (vUkir < 3.5) {
          vec3 aU = abs(vArah), pU = vec3(vAsal.x, vAsal.y + 1.15, vAsal.z) / 1.68, dX = dFdx(pU), dY = dFdy(pU), tU, bU; vec2 k, kX, kY;
          if (aU.y > aU.x && aU.y > aU.z) { k = pU.xz; kX = dX.xz; kY = dY.xz; tU = vec3(1.0, 0.0, 0.0); bU = vec3(0.0, 0.0, 1.0); }
          else if (aU.x > aU.z) { k = pU.zy; kX = dX.zy; kY = dY.zy; tU = vec3(0.0, 0.0, 1.0); bU = vec3(0.0, 1.0, 0.0); }
          else { k = pU.xy; kX = dX.xy; kY = dY.xy; tU = vec3(1.0, 0.0, 0.0); bU = vec3(0.0, 1.0, 0.0); }
          vec2 nU = textureGrad(uUkir, vec3(k, floor(vUkir + 0.5)), kX, kY).xy * 2.0 - 1.0;
          normal = normalize(normal + (normalMatrix * tU * nU.x + normalMatrix * bU * nU.y) * (vUkir < 0.5 ? 0.55 : 0.85));
        }`);
      if (teduh) s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        { cerahK = smoothstep(0.3, 0.72, texture2D(uBayang, vDunia.xz / ${f(teduh.jangkau * 2)} + 0.5).r); float cerah = 1.0; reflectedLight.directDiffuse *= cerah; reflectedLight.directSpecular *= cerah; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        // Bidang datar yang menghadap kamera tidak kena, jadi yang bercahaya hanya pinggiran yang melengkung.
        float tepiK = smoothstep(0.68, 0.74, 1.0 - saturate(dot(nonPerturbedNormal, normalize(vViewPosition)))) * 0.22;
        // Karakternya selalu sedikit lebih terang dan hangat daripada kotanya, juga di map malam.
        // Dua nada: kena dari arah mukanya terhadap matahari dan bayangan benda lain, tanpa ukirannya supaya batasnya bersih.
        { vec3 L = directionalLights[0].direction; float rata = dot(nonPerturbedNormal, L), timbulK = dot(normal, L), sinar = mix(1.0, dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(material.diffuseColor * directionalLights[0].color, vec3(0.3183099)) * max(timbulK, 0.04)), smoothstep(0.04, 0.16, timbulK)), kena = smoothstep(${f(batas)}, ${f(batas + 0.09)}, rata) * smoothstep(0.3, 0.6, sinar) * cerahK;${cerah ? ` kena = max(kena, ${cerah});` : ''}
          vec3 wK = max(vec3(0.0), mix(vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722))), diffuseColor.rgb, 1.1));
          outgoingLight = wK * ${garis === 1 ? 'mix(mix(uNada2, uNada1, kena), vec3(1.0, 0.95, 0.88) * mix(0.62, 1.0, kena), 0.4)' : 'mix(uNada2, uNada1, kena)'} * (1.0 + clamp(timbulK - rata, -0.4, 0.4) * 0.32) + (reflectedLight.directSpecular + reflectedLight.indirectSpecular) * ${ukir ? '(vUkir > 3.5 ? 0.55 : 0.0)' : cetak ? '0.12' : '0.0'} + totalEmissiveRadiance; }
        outgoingLight += uTepi * ${f(tepi)} * tepiK * (0.3 + diffuseColor.rgb);
        ${akhir}
        #include <opaque_fragment>
        ${cetak ? `{ vec4 c = bacaPantul(vDunia, (normal.xy - nonPerturbedNormal.xy) * 0.02) * mix(1.0, 0.4, diffuseColor.a); float a = c.a + gl_FragColor.a * (1.0 - c.a); gl_FragColor = vec4((c.rgb + gl_FragColor.rgb * gl_FragColor.a * (1.0 - c.a)) / max(a, 1e-4), a); }`
          : `if (uCara > 0.5) { float a = exp(-max(vDunia.y - uBidang, 0.0) * 0.42); gl_FragColor = vec4(gl_FragColor.rgb * a, a); }`}`);
    };
    m.customProgramCacheKey = () => `kilau-${!!ukir}-${teduh ? teduh.jangkau : 0}-${!!cetak}-${tepi}-${garis}-${batas}-${kunci}`; return m;
  }
  // Jendela dan lampu yang menyala.
  bahanNyala(isi) {
    const m = new MeshBasicMaterial(isi); m.userData.lapis = [PADAT, PIJAR];
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDunia;').replace('#include <project_vertex>', '#include <project_vertex>\nvec4 dK = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\ndK = instanceMatrix * dK;\n#endif\nvDunia = (modelMatrix * dK).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uCara, uBidang, uTengah; varying vec3 vDunia;').replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uCara > 2.5) { gl_FragColor = vec4(1.0 / gl_FragCoord.w - uTengah, 0.0, 0.0, 1.0); return; }').replace('#include <opaque_fragment>', '#include <opaque_fragment>\nif (uCara > 0.5 && uCara < 1.5) { float a = exp(-max(vDunia.y - uBidang, 0.0) * 0.42); gl_FragColor = vec4(gl_FragColor.rgb * a * 1.6, a); }');
    };
    m.customProgramCacheKey = () => 'kilau-nyala'; return m;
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
    const m = new ShaderMaterial({ ...MENIMPA, depthWrite: false, toneMapped: false, uniforms: { ...b.uTeduh, ...b.uPantulan, uWarna: { value: new Color(warna).convertLinearToSRGB() }, uPekat: { value: pekat } },
      vertexShader: 'varying vec3 vDunia; void main() { vec4 p = modelMatrix * vec4(position, 1.0); vDunia = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader: `uniform sampler2D uBayang; uniform vec3 uWarna; uniform float uPekat; ${BACA_PANTUL}
        void main() {
          vec2 k = vDunia.xz / ${f(b.jangkau * 2)} + 0.5; vec2 luar = step(vec2(0.0), k) * step(k, vec2(1.0));
          float a = smoothstep(0.26, 0.66, 1.0 - texture2D(uBayang, k).r) * luar.x * luar.y * uPekat; vec4 c = bacaPantul(vDunia, vec2(0.0));
          vec3 w = c.a > 0.001 ? sRGBTransferOETF(vec4(c.rgb / c.a, 1.0)).rgb * c.a : vec3(0.0);
          gl_FragColor = vec4(w + uWarna * a * (1.0 - c.a), c.a + a * (1.0 - c.a));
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
            float jauh = (0.3 * (n0 - n1) + 1.2 * (n1 - n2) + 2.9 * (n2 - n3) + 5.6 * n3) / n0, lebar = clamp(jauh * 0.115, 0.035, 0.62) * uSatuan.x; terang = 0.0;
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
    this.pendar?.forEach(x => x.dispose()); this.pendar = null; if (!t) return;
    // Lembar pertama memakai kedalaman supaya lampu di balik bangunan tidak ikut berpijar.
    let x = Math.round(w / (t > 1 ? 2 : 3)), y = Math.round(h / (t > 1 ? 2 : 3)); this.pendar = []; for (let i = 0; i < 5 && x > 7 && y > 7; i++) { this.pendar.push(new WebGLRenderTarget(x, y, { type: this.halus, depthBuffer: !i })); x = x >> 1; y = y >> 1; }
  }

  // `urut`: nomor gambar di permainan yang berjalan. Pantulannya bergantian satu bidang tiap gambar; matriksnya ikut tersimpan, jadi tetap pas.
  gambar(adegan, kamera, titik = 48, urut = 0) {
    const { r, u } = this; r.getDrawingBufferSize(this.ukuran); this.sesuaikan(this.ukuran.x, this.ukuran.y);
    r.setClearColor(0, 0);
    if (r.shadowMap.needsUpdate || r.shadowMap.autoUpdate || !this.sudah) {
      this.sudah = true; r.setRenderTarget(this.bidang[0].kasar); r.render(adegan, this.kosong); this.bidang.forEach(b => this.hitungTeduh(b, titik));   // tidak menggambar apa-apa, hanya memperbarui peta bayangannya
    }
    const otomatis = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    const aktif = this.bidang.filter(b => this.tingkat >= b.perlu); for (const [i, b] of aktif.entries()) { if (urut > 2 && aktif.length > 1 && i !== urut % aktif.length) continue; this.cerminkan(b, kamera); u.uCara.value = 1; u.uBidang.value = b.y; r.setRenderTarget(b.pantul); r.clear(); r.render(adegan, b.kamera); }
    this.gambarGaris(adegan, kamera); u.uCara.value = 0; r.setRenderTarget(null); r.render(adegan, kamera);
    if (this.pendar?.length > 1) {
      const L = kamera.layers.mask, P = this.pendar, uP = this.uP; kamera.layers.set(PADAT); kamera.layers.enable(PIJAR); u.uCara.value = 2; r.setRenderTarget(P[0]); r.setClearColor(0, 1); r.clear(); r.setClearColor(0, 0); uP.uTopeng.value = P[0].texture; r.render(adegan, kamera); kamera.layers.mask = L; u.uCara.value = 0;
      const pakai = (t) => { uP.uT.value = t.texture; uP.uPx.value.set(0.5 / t.width, 0.5 / t.height); }, bersih = r.autoClear;
      for (let i = 1; i < P.length; i++) { pakai(P[i - 1]); this.lukis(this.turun, P[i]); }
      r.autoClear = false; for (let i = P.length - 1; i > 1; i--) { pakai(P[i]); this.lukis(this.naik, P[i - 1]); }
      pakai(P[1]); this.lukis(this.tempel, null); r.autoClear = bersih;
    }
    r.shadowMap.autoUpdate = otomatis;
  }
  dispose() { this.buang.forEach(x => x.dispose()); this.pendar?.forEach(x => x.dispose()); }
}
