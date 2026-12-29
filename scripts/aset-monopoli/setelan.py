"""Setelan baju pengganti untuk karakter Talqeeh Boardgame, dipakai kalau dua pemain atau lebih memilih karakter yang sama.

  python -I scripts/aset-monopoli/setelan.py [nama ...]

Yang diganti hanya warna bajunya: tiap titik gambar kulit modelnya dicocokkan dengan warna acuan, lalu kain yang dipilih digeser ke warna
baru dengan terang-gelap lipatannya tetap. Kulit, rambut, mata, bordir, dan tas tidak berubah. Keluarannya:
  public/assets/monopoli/tokoh3d/<nama>-s<1..3>.webp   untuk bidak di papan
  docs/karakter-meshy/setelan/<nama>-s<1..3>.png       untuk mencetak potretnya (karakter.html, tidak ikut di git)"""
import io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image

AKAR = Path(__file__).resolve().parents[2]
JENIS = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
LEBAR = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

# Warna yang selalu dibiarkan: kulit, kain putih, bordir, sepatu dan tas cokelat, rambut, hitam mata.
TETAP = '#f3a766 #ee9a54 #d78f54 #ca8554 #f39e6a #f0d3ad #ead2bc #f3d5b3 #96855a #b3896a #90704b #615932 #482919 #3e241c #4b2b22 #322617 #2a1c17 #120a09'.split()
MERAH, BIRU, HIJAU, KUNING, COKELAT = '#a83a2c', '#2f659a', '#1f6b4a', '#d29a2e', '#7d5226'
"""Tiap bagian: (warna aslinya, warna di setelan 1, 2, 3). `kepala`: bagian kepalanya juga boleh berubah (kerudung, peci); kalau tidak,
kepala dibiarkan supaya rambut gelap tidak ikut. `tangan`: tangannya dilindungi karena warnanya mirip bajunya. `kacamata`: bingkainya ikut berganti. `tetap`: warna tambahan yang
dibiarkan."""
ISI = {
    'maba-putra': dict(bagian=[('#7f8056 #8d8d62 #6a634a', MERAH, BIRU, KUNING)], tetap='#3a342a #2c2f23 #242a1d #34261d #c69d71'),
    'maba-putri': dict(kepala=1, bagian=[('#989660 #a4a06c #918757', '#c4604a', '#5f93bd', '#d39a35'), ('#746a3a #6f6536 #665d30', '#7a342a', '#2c4f76', '#6e4a22'), ('#424725 #3b3e1d', '#4a1f1a', '#1d3450', '#432c16')], tetap='#e2c08b #e9c793 #ecaa64'),
    'thalib-putra': dict(bagian=[('#1f1e2b #22212c #1d1c28', HIJAU, '#8a2632', '#b9822f'), ('#333038 #2a292e', '#38423c', '#45353a', '#4a3f33')], tetap='#291f1a #2e251e #79492e #673f27 #f3c2a6'),
    'thalib-putri': dict(kepala=1, bagian=[('#1c1e34 #1a1c2f #212338', '#1c5f45', '#7c2230', '#b97a22'), ('#374156 #303343', '#5a9274', '#b85a52', '#7a5427')], tetap='#894f26 #734422 #3b2819 #f8ae70 #f8d2ad'),
    'mulazim-putra': dict(tangan=1, bagian=[('#b29473 #ab8e6a #9e7d5c #c49f7d #cdb59b', '#8fa27c', '#8199b0', '#8a6a4c'), ('#804510 #846547', '#1f6b4a', '#27466f', '#7d2430')], tetap='#5d402c #4f3421 #251d18 #dbd0bd #dfa87b'),
    'mulazim-putri': dict(kepala=1, bagian=[('#9b3914 #943611 #87310f #a75830', '#1f7a5c', '#2d639a', '#8a2030')], tetap='#6f2f14 #602912 #462313 #ecb68c #e4ad83 #f0a064 #c88056'),
    'bahits-putra': dict(kepala=1, bagian=[('#5b111b #56101a #4e0f19 #641c24', '#24487a', '#1f5f42', '#96642c')], tetap='#ba826b #865043 #e6bba0'),
    'bahits-putri': dict(kepala=1, kacamata=1, bagian=[('#6e061b #68061a', '#27549a', '#1c6b48', '#b87a26'), ('#5c0f1d #55101b #480f13 #6b272c', '#1f3d68', '#1a4a35', '#74481f')], tetap='#4a261c #3e1f17 #87463f #b57465'),
    'azhariy-putra': dict(bagian=[('#082b10 #09280f #0f1a00', '#6b1a26', '#1d3a68', '#6b4521'), ('#31421c #1a3316', '#a14a3a', '#4f7aa6', '#a5803c')], tetap='#383125 #524c35 #6e0911'),
    'azhariy-putri': dict(kepala=1, bagian=[('#0d3b1a #0d3616', '#8a2030', '#28518c', '#a06c28'), ('#162d17 #172513 #151700', '#5e1722', '#1b3459', '#5f3f1e')], tetap='#3b391e'),
    'syaikh-putra': dict(bagian=[('#1c161f #291f28', '#17533a', '#6b1a26', '#74502a')], tetap='#5f4c41 #816350 #680a17'),
    'syaikh-putri': dict(kepala=1, bagian=[('#1f1a26 #231d2b #211b28 #2a222e', '#17533a', '#6b1a26', '#74502a')], tetap='#352015 #87674e #5f4333 #291614'),
}

rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], 'f8') / 255
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]])
ke_lab = lambda c: np.cbrt(np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4) @ M1.T) @ M2.T


def ke_rgb(x):
    c = np.clip((x @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T, 0, 1)
    return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)


def buka(berkas):
    isi = berkas.read_bytes(); n = struct.unpack('<I', isi[12:16])[0]; J, B = json.loads(isi[20:20 + n]), isi[28 + n:]

    def ambil(i):
        a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = LEBAR[a['type']]; t = np.dtype(JENIS[a['componentType']])
        langkah = v.get('byteStride') or t.itemsize * c; awal = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        x = np.lib.stride_tricks.as_strided(np.frombuffer(B, 'u1', offset=awal)[:langkah * (a['count'] - 1) + t.itemsize * c], (a['count'], t.itemsize * c), (langkah, 1)).copy().view(t).reshape(-1, c)
        return x.astype('f8') / np.iinfo(t).max if a.get('normalized') else x

    P = next(m for m in J['meshes'])['primitives'][0]; g = J['images'][J['textures'][J['materials'][P['material']]['pbrMetallicRoughness']['baseColorTexture']['index']].get('extensions', {}).get('EXT_texture_webp', {}).get('source', J['textures'][J['materials'][P['material']]['pbrMetallicRoughness']['baseColorTexture']['index']].get('source'))]
    v = J['bufferViews'][g['bufferView']]; gambar = Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
    A = P['attributes']; kulit = J['skins'][0]; nama = [J['nodes'][j]['name'].split(':')[-1] for j in kulit['joints']]
    letak, normal, uv, sendi, bobot = (ambil(A[k]).astype('f8') for k in ('POSITION', 'NORMAL', 'TEXCOORD_0', 'JOINTS_0', 'WEIGHTS_0'))
    m = ambil(kulit['inverseBindMatrices'])[nama.index('Head')].reshape(4, 4).T.astype('f8'); p = letak @ m[:3, :3].T + m[:3, 3]; p /= p[:, 1].max(); q = normal @ m[:3, :3].T; q /= np.maximum(np.linalg.norm(q, axis=1, keepdims=True), 1e-9)
    berat = lambda kata: sum(np.where(np.isin(sendi[:, k], [i for i, n in enumerate(nama) if kata in n]), bobot[:, k], 0) for k in range(4))
    # Sekitar mata dan alisnya saja, supaya kain di bawah dagu tetap ikut berganti.
    muka = ((q[:, 2] > 0.1) & (np.hypot(p[:, 0] / 0.3, (p[:, 1] - 0.36) / 0.17) < 1)).astype('f8')
    return gambar, uv, ambil(P['indices']).reshape(-1, 3).astype(int), np.stack([berat('Head'), berat('Hand'), muka], 1)


def bentang(uv, segi, nilai, n):
    """Sebarkan nilai titik modelnya ke gambar kulitnya, lalu isi celah di antara potongannya."""
    h, ada = np.zeros((n, n, nilai.shape[1])), np.zeros((n, n), bool)
    for a, b, c in segi:
        t = uv[[a, b, c]] * n - 0.5; x0, y0 = np.maximum(np.floor(t.min(0)).astype(int), 0); x1, y1 = np.minimum(np.ceil(t.max(0)).astype(int), n - 1)
        if x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1)); (ax, ay), (bx, by), (cx, cy) = t; d = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(d) < 1e-9: continue
        u = ((by - cy) * (X - cx) + (cx - bx) * (Y - cy)) / d; v = ((cy - ay) * (X - cx) + (ax - cx) * (Y - cy)) / d; w = 1 - u - v; k = (u > -.02) & (v > -.02) & (w > -.02)
        h[Y[k], X[k]] = u[k][:, None] * nilai[a] + v[k][:, None] * nilai[b] + w[k][:, None] * nilai[c]; ada[Y[k], X[k]] = True
    for _ in range(12):
        for sumbu, geser in ((0, 1), (0, -1), (1, 1), (1, -1)):
            s, a = np.roll(h, geser, sumbu), np.roll(ada, geser, sumbu); baru = a & ~ada; h[baru] = s[baru]; ada |= baru
    return h


def warnai(nama, berkas):
    gambar, uv, segi, nilai = buka(berkas); n = gambar.width; d = ISI[nama]; x = np.asarray(gambar, 'f8') / 255; L = ke_lab(x)
    peta = bentang(uv, segi, nilai, 512); peta = np.stack([np.asarray(Image.fromarray(peta[..., i].astype('f4')).resize((n, n), Image.BILINEAR)) for i in range(3)], -1)
    acuan, milik = [], []
    for i, (asal, *_) in enumerate(d['bagian']): acuan += asal.split(); milik += [i] * len(asal.split())
    biar = TETAP + d.get('tetap', '').split(); acuan += biar; milik += [-1] * len(biar)
    jauh = np.stack([((L - ke_lab(rgb(h))) ** 2 * [0.55, 1.6, 1.6]).sum(-1) for h in acuan], -1); jauh -= jauh.min(-1, keepdims=True); w = np.exp(-jauh / (2 * 0.017 ** 2)); w /= w.sum(-1, keepdims=True)
    boleh = np.ones((n, n)) if d.get('kacamata') else 1 - np.clip(peta[..., 2] * 1.6 - 0.3, 0, 1)
    if not d.get('kepala'): boleh *= 1 - np.clip(peta[..., 0] * 3 - 1, 0, 1)
    if d.get('tangan'): boleh *= 1 - np.clip(peta[..., 1] * 3 - 1, 0, 1)
    hasil = []
    for s in range(3):
        y = L.copy()
        for i, (asal, *ke) in enumerate(d['bagian']):
            b = w[..., [k for k, m in enumerate(milik) if m == i]].sum(-1) * boleh; inti = b > 0.8; rata = L[inti].mean(0) if inti.any() else ke_lab(rgb(asal.split()[0])); T = ke_lab(rgb(ke[s]))
            beda = L - rata; terang = np.clip(T[0] + beda[..., 0] * 1.1, 0.12, 0.95); kain = np.concatenate([terang[..., None], T[1:] * np.clip(terang / T[0], 0.6, 1.15)[..., None] + beda[..., 1:] * 0.35], -1); y += b[..., None] * (kain - L)
        hasil.append(Image.fromarray(np.round(ke_rgb(y) * 255).astype('u1')))
    return hasil


if __name__ == '__main__':
    main, cetak = AKAR / 'public/assets/monopoli/tokoh3d', AKAR / 'docs/karakter-meshy/setelan'; cetak.mkdir(exist_ok=True)
    for nama in sys.argv[1:] or ISI:
        for s, g in enumerate(warnai(nama, main / f'{nama}.glb'), 1): g.save(main / f'{nama}-s{s}.webp', quality=82, method=6)
        asli = AKAR / f'docs/karakter-meshy/model/{nama}.glb'
        if asli.exists():
            for s, g in enumerate(warnai(nama, asli), 1): g.save(cetak / f'{nama}-s{s}.png')
        print(nama, *(f'{(main / f"{nama}-s{s}.webp").stat().st_size // 1024} KB' for s in (1, 2, 3)), flush=True)
