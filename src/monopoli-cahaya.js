/* Cahaya papan 3D Talqeeh Boardgame: bayangan berpinggir lembut, awan, lampu, kilap, dan pantulan bangunan di papan.
   Semuanya dihitung saat menggambar bahannya, tanpa lapisan gambar tambahan, jadi tetap ringan di HP.
   Dipakai monopoli-3d.js. */
import { ShaderChunk, WebGLRenderTarget, SRGBColorSpace, LinearMipmapLinearFilter, Camera, CanvasTexture, PlaneGeometry, Vector3 } from 'three';

/* ── Bayangan lembut ──
   Bawaan three.js mengambil 5 titik; di sini lebih banyak dan tersebar lebih lebar. Kedalamannya mengikuti kemiringan permukaan,
   supaya bayangan selebar ini tidak menimbulkan bintik-bintik di permukaan yang terkena matahari. */
const bayangLembut = (titik) => `${ShaderChunk.shadowmap_pars_fragment.replace('float getShadow( sampler2DShadow', 'float getShadowAsli( sampler2DShadow')}
#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_PCF )
  float getShadow( sampler2DShadow peta, vec2 ukuran, float kuat, float bias, float jari, vec4 letak ) {
    vec3 p = letak.xyz / letak.w, dX = dFdx( p ), dY = dFdy( p );
    bool luar = p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 || p.z > 1.0;
    float det = dX.x * dY.y - dX.y * dY.x; vec2 miring = vec2( 0.0 );
    if ( abs( det ) > 1e-12 ) miring = clamp( vec2( dY.y * dX.z - dX.y * dY.z, dX.x * dY.z - dY.x * dX.z ) / det, vec2( -3.0 ), vec2( 3.0 ) );
    float phi = interleavedGradientNoise( gl_FragCoord.xy ) * 6.2831853, terang = 0.0;
    for ( int i = 0; i < ${titik}; i ++ ) { vec2 g = vogelDiskSample( i, ${titik}, phi ) * jari / ukuran; terang += textureLod( peta, vec3( p.xy + g, p.z + bias + dot( g, miring ) ), 0.0 ); }
    return luar ? 1.0 : mix( 1.0, terang / ${titik}.0, kuat );
  }
#endif`;

/* ── Pantulan bangunan ──
   Arah kamera tidak pernah berubah, jadi bayangan cermin kota di atas papan cukup digambar sekali ke satu gambar, lalu dipakai
   terus sampai ada rumah belajar atau pohon yang berubah. Titik (x, y, z) terlihat tercermin di (x, z) + y × LERENG. */
const SETENGAH = 8.2, TINGGI = 8;
export const LAPIS_PANTUL = 1;   // benda yang ikut tercermin
export class Pantulan {
  constructor(px) {
    this.kanvas = new WebGLRenderTarget(px, px, { generateMipmaps: true, minFilter: LinearMipmapLinearFilter, colorSpace: SRGBColorSpace });
    this.kamera = new Camera(); this.kamera.layers.set(LAPIS_PANTUL); this.basi = true;
  }
  gambar(r, adegan, u, arah) {
    const l = arah.x / arah.y, S = SETENGAH, latar = adegan.background, lama = r.getRenderTarget();
    this.kamera.projectionMatrix.set(1 / S, l / S, 0, 0, 0, l / S, 1 / S, 0, 0, 2 / TINGGI, 0, -1, 0, 0, 0, 1); this.kamera.projectionMatrixInverse.copy(this.kamera.projectionMatrix).invert();
    adegan.background = null; u.uBakar.value = 1; r.setRenderTarget(this.kanvas); r.setClearColor(0, 0); r.clear(); r.render(adegan, this.kamera);
    r.setRenderTarget(lama); u.uBakar.value = 0; adegan.background = latar; this.basi = false;
  }
  dispose() { this.kanvas.dispose(); }
}

/* ── Cuaca dan cahaya yang berlaku untuk semua permukaan ──
   `u`: uniform bersama milik Dunia. `kunci` harus beda untuk tiap bahan supaya shadernya tidak tertukar.
   `balok`: bangunan dan tokoh. `licin`: sekuat apa bangunan tercermin (papan dan sungai). `air`: permukaannya beriak.
   `kilap`: sekuat apa cahaya langit memantul. `basah`: papan sehabis hujan. `titik`: jumlah titik bayangan. */
export const cuaca = (m, u, kunci, { balok = false, licin = 0, air = false, kilap = 0, basah = false, titik = 8 } = {}) => {
  const lama = m.onBeforeCompile, n = u.uLampu.value.length, f = (x) => x.toFixed(3);
  m.onBeforeCompile = (s) => {
    lama.call(m, s); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vTempat;${balok ? ' attribute vec4 nyala; varying vec3 vNyala; uniform float uJam;' : ''}`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>\nvTempat = (modelMatrix * vec4(transformed, 1.0)).xyz;${balok ? ' vNyala = nyala.rgb;' : ''}`);
    // Daun dan semak bergoyang pelan; pangkalnya diam.
    if (balok) s.vertexShader = s.vertexShader.replace('#include <project_vertex>', 'if (nyala.a > 0.0) { float gA = uJam * 1.5 + position.x * 0.9 + position.z * 0.7; transformed.xz += vec2(sin(gA) + 0.4 * sin(gA * 2.3), 0.6 * cos(gA * 0.8)) * nyala.a * 0.075; }\n#include <project_vertex>');
    s.fragmentShader = s.fragmentShader.replace('#include <shadowmap_pars_fragment>', bayangLembut(titik)).replace('#include <common>', `#include <common>
      varying vec3 vTempat; ${balok ? 'varying vec3 vNyala; uniform vec3 uTanah;' : ''} uniform float uJam, uAwan, uNyala, uBakar; uniform vec4 uLampu[${n}]; uniform vec3 uKotak, uKilap; uniform sampler2D uPantul;
      float acakC(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float bisikC(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(acakC(i), acakC(i + vec2(1, 0)), f.x), mix(acakC(i + vec2(0, 1)), acakC(i + vec2(1, 1)), f.x), f.y); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float kenaM = 0.0;
      #if NUM_DIR_LIGHTS > 0
        kenaM = clamp(dot(reflectedLight.directDiffuse, vec3(1.0)) / max(1e-4, dot(diffuseColor.rgb * directionalLights[0].color, vec3(1.0)) * max(0.05, dot(normal, directionalLights[0].direction)) * RECIPROCAL_PI), 0.0, 1.0);
      #endif
      vec2 pAwan = vTempat.xz * 0.15 + uJam * vec2(0.045, 0.02);
      float awanM = 1.0 - uAwan * smoothstep(0.46, 0.7, bisikC(pAwan) * 0.68 + bisikC(pAwan * 2.7) * 0.32);
      reflectedLight.directDiffuse *= awanM;
      vec2 riakP = vec2(0.0);
      ${balok ? `
      // Cahaya yang memantul dari papan ke dinding bagian bawah.
      float tinggiB = vTempat.y < -0.1 ? vTempat.y + 1.8 : vTempat.y;
      reflectedLight.indirectDiffuse += diffuseColor.rgb * uTanah * exp(-max(tinggiB, 0.0) * 1.7) * (1.0 - abs(inverseTransformDirection(normal, viewMatrix).y));
      // Kaca jendela sesekali memantulkan langit.
      float kacaB = step(0.02, vNyala.r) * (1.0 - uNyala) * (1.0 - uBakar);
      totalEmissiveRadiance += vec3(1.0, 0.97, 0.88) * kacaB * smoothstep(0.55, 1.0, sin(vTempat.y * 1.5 + (vTempat.x - vTempat.z) * 0.8 - uJam * 0.55)) * 0.55 * (0.35 + 0.65 * kenaM);` : ''}
      ${air ? 'riakP = vec2(bisikC(vTempat.xz * 2.1 + uJam * 0.32), bisikC(vTempat.zx * 2.1 - uJam * 0.27 + 7.0)) - 0.5;' : ''}
      ${kilap ? `
      vec3 pandang = normalize(vTempat - cameraPosition), cermin = reflect(pandang, normalize(vec3(riakP.x * 0.16, 1.0, riakP.y * 0.16)));
      totalEmissiveRadiance += uKilap * ${f(kilap)} * pow(max(1e-4, dot(cermin, uKotak)), 70.0) * (0.4 + 0.6 * kenaM) * awanM;` : ''}
      if (uNyala > 0.0) {
        float sinarL = 0.0, silauL = 0.0;
        for (int i = 0; i < ${n}; i++) {
          vec3 dL = uLampu[i].xyz - vTempat; float qL = 1.0 + dot(dL, dL) * 0.85; sinarL += uLampu[i].w / (qL * qL);
          ${kilap ? 'float jL = max(0.0, dot(dL, cermin)); vec3 sL = dL - cermin * jL; silauL += uLampu[i].w / ((1.0 + dot(sL, sL) * 26.0) * (1.0 + jL * 0.5));' : ''}
        }
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.62, 0.28) * sinarL * uNyala;
        ${kilap ? `totalEmissiveRadiance += vec3(1.0, 0.7, 0.36) * silauL * uNyala * ${f(air ? 0.5 : basah ? 0.26 : 0.24)};` : ''}
        ${balok ? 'totalEmissiveRadiance += vNyala * uNyala * 1.35;' : ''}
      }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      ${balok ? 'gl_FragColor *= mix(1.0, exp(-max(vTempat.y, 0.0) * 0.5), uBakar);' : ''}
      ${licin ? `vec4 cerminP = texture2D(uPantul, vTempat.xz / ${f(SETENGAH * 2)} + 0.5 + riakP * 0.022, ${f(basah || air ? 0.8 : 1.9)}); float kuatP = ${f(licin)}${basah ? ' * (0.45 + 0.55 * smoothstep(0.35, 0.62, bisikC(vTempat.xz * 0.9)))' : ''};
      gl_FragColor.rgb = gl_FragColor.rgb * (1.0 - cerminP.a * kuatP) + cerminP.rgb * kuatP;` : ''}`);
  };
  m.customProgramCacheKey = () => `${kunci}-${n}-${titik}`; return m;
};

/* ── Bayangan lembut di bawah tokoh ──
   Tokoh selalu bergerak, jadi bayangannya selembar gambar yang memanjang menjauhi matahari. Ukurannya dalam kelipatan
   lebar badan: `scale` 1 berarti badannya berjari-jari 1. */
export const bayangTokoh = ([mx, my, mz]) => {
  const panjang = Math.min(1.5, Math.hypot(mx, mz) / my) * 1.35, c = document.createElement('canvas'), g = c.getContext('2d'), k = 48; c.width = 256; c.height = 128;
  for (let i = 0; i < 16; i++) {
    const u = i / 15, x = 64 + u * panjang * k, r = (1.18 - u * 0.12) * k, w = g.createRadialGradient(x, 64, 0, x, 64, r), a = 0.16 * (1 - u * 0.72);
    w.addColorStop(0, `rgba(255,255,255,${a})`); w.addColorStop(0.5, `rgba(255,255,255,${a * 0.72})`); w.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = w; g.fillRect(0, 0, 256, 128);
  }
  const map = new CanvasTexture(c), p = Math.hypot(mx, mz), arah = new Vector3(-mx / p, 0, -mz / p);
  const geo = new PlaneGeometry(256 / k, 128 / k).translate(64 / k, 0, 0).rotateX(-Math.PI / 2).rotateY(Math.atan2(-arah.z, arah.x));
  return { map, geo, arah, condong: Math.min(1.5, p / my) };
};
