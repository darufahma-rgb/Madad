"""Kecilkan model karakter dari Meshy (GLB, rangka Mixamo) untuk bidak Talqeeh Boardgame.

  python -I scripts/aset-monopoli/kecilkan-glb.py masuk.glb public/assets/monopoli/tokoh3d/maba-putra.glb

Yang disimpan: badan, rangka, satu gambar warna (WebP), dan gerakan diam, jalan, lari, sorak. Yang dibuang: gambar kilap dan
tonjolan, skala tulang, serta gerakan jari. Angkanya disimpan sebagai bilangan bulat kecil (KHR_mesh_quantization)."""
import io, json, struct, sys
import numpy as np
from PIL import Image

SISI, MUTU, FPS = 768, 82, 15
NAMA = [('sorak', ('cheer', 'victory')), ('diam', ('idle',)), ('lari', ('run',)), ('jalan', ('walk',))]
JENIS = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}
LEBAR = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}

masuk, keluar = sys.argv[1:3]
isi = open(masuk, 'rb').read()
assert isi[:4] == b'glTF', 'bukan berkas GLB'
n = struct.unpack('<I', isi[12:16])[0]
J, B = json.loads(isi[20:20 + n]), isi[28 + n:]


def ambil(i):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = LEBAR[a['type']]
    assert 'sparse' not in a and not v.get('byteStride'), 'susunan datanya belum didukung'
    x = np.frombuffer(B, JENIS[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)
    if a.get('normalized'): x = x.astype('f8') / np.iinfo(x.dtype).max
    return x


data, potongan, larik = bytearray(), [], []


def simpan(b, **lain):
    while len(data) % 4: data.append(0)
    potongan.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(b), **lain}); data.extend(b); return len(potongan) - 1


def tambah(x, jenis, tipe, normal=False, sasaran=None, batas=False):
    c, x = LEBAR[tipe], np.asarray(x)
    lebar = np.dtype(JENIS[jenis]).itemsize * c; isian = -lebar % 4 if sasaran == 34962 else 0
    b = x.astype(JENIS[jenis]).reshape(len(x), -1)
    mentah = b.tobytes() if not isian else b''.join(r.tobytes() + b'\0' * isian for r in b)
    v = simpan(mentah, **({'target': sasaran} if sasaran else {}), **({'byteStride': lebar + isian} if sasaran == 34962 else {}))
    a = {'bufferView': v, 'componentType': jenis, 'count': len(x), 'type': tipe}
    if normal: a['normalized'] = True
    if batas: a['min'], a['max'] = b.min(0).tolist(), b.max(0).tolist()
    larik.append(a); return len(larik) - 1


bulat = lambda x, m: np.clip(np.round(np.asarray(x, 'f8') * m), -m, m)

# ── Badan ──
simpul_badan = next(i for i, x in enumerate(J['nodes']) if 'mesh' in x and 'skin' in x)
bentuk = J['meshes'][J['nodes'][simpul_badan]['mesh']]['primitives']; assert len(bentuk) == 1, 'modelnya lebih dari satu bagian'
P = bentuk[0]; A = P['attributes']
letak = ambil(A['POSITION']).astype('f8'); tengah = (letak.min(0) + letak.max(0)) / 2; besar = np.abs(letak - tengah).max()
uv = ambil(A['TEXCOORD_0']).astype('f8'); uv = np.clip(uv, 0, 1)
bobot = ambil(A['WEIGHTS_0']).astype('f8'); bobot /= bobot.sum(1, keepdims=True); w = np.floor(bobot * 255)
w[np.arange(len(w)), bobot.argmax(1)] += 255 - w.sum(1)
titik = {
    'POSITION': tambah(bulat((letak - tengah) / besar, 32767), 5122, 'VEC3', True, 34962, True),
    'NORMAL': tambah(bulat(ambil(A['NORMAL']), 127), 5120, 'VEC3', True, 34962),
    'TEXCOORD_0': tambah(np.round(uv * 65535), 5123, 'VEC2', True, 34962),
    'JOINTS_0': tambah(ambil(A['JOINTS_0']), 5121, 'VEC4', False, 34962),
    'WEIGHTS_0': tambah(w, 5121, 'VEC4', True, 34962),
}
urut = ambil(P['indices']).ravel(); sudut = tambah(urut, 5123 if len(letak) < 65536 else 5125, 'SCALAR', sasaran=34963)

# ── Rangka ── Letak titik yang diperkecil dikembalikan ke ukuran asli lewat matriks tulangnya.
K = J['skins'][J['nodes'][simpul_badan]['skin']]
balik = np.eye(4); balik[:3, :3] *= besar; balik[:3, 3] = tengah
ibm = np.array([(m.reshape(4, 4).T @ balik).T.ravel() for m in ambil(K['inverseBindMatrices']).astype('f8')])
matriks = tambah(ibm, 5126, 'MAT4')
simpul = [{k: v for k, v in x.items() if k in ('name', 'children', 'translation', 'rotation', 'scale', 'mesh', 'skin')} for x in J['nodes']]
simpul[simpul_badan].update(mesh=0, skin=0)

# ── Gerakan ──
def pada(waktu, nilai, t, putaran):
    i = np.clip(np.searchsorted(waktu, t, 'right') - 1, 0, max(0, len(waktu) - 2)); j = np.minimum(i + 1, len(waktu) - 1)
    u = np.clip((t - waktu[i]) / np.maximum(waktu[j] - waktu[i], 1e-9), 0, 1)[:, None]; a, b = nilai[i], nilai[j]
    if putaran: b = np.where((a * b).sum(1, keepdims=True) < 0, -b, b)
    x = a + (b - a) * u
    return x / np.linalg.norm(x, axis=1, keepdims=True) if putaran else x


gerak = {}
for an in J.get('animations', []):
    nama = next((k for k, kata in NAMA if any(q in an['name'].lower() for q in kata)), None)
    if not nama or nama in gerak: print('dilewati:', an['name']); continue
    jalur = {}
    for c in an['channels']:
        s = an['samplers'][c['sampler']]; tj = c['target']; assert s.get('interpolation', 'LINEAR') != 'CUBICSPLINE'
        if tj['path'] in ('rotation', 'translation'): jalur[tj['node'], tj['path']] = (ambil(s['input']).ravel().astype('f8'), ambil(s['output']).astype('f8'))
    awal, akhir = min(x[0][0] for x in jalur.values()), max(x[0][-1] for x in jalur.values()); lama = akhir - awal
    t = np.linspace(awal, akhir, max(2, round(lama * FPS) + 1)); hasil = {}
    for (i, macam), (wk, nl) in jalur.items():
        tulang = simpul[i]['name'].split(':')[-1]
        if macam == 'translation' and tulang != 'Hips': continue
        x = pada(wk, nl, t, macam == 'rotation')
        if macam == 'rotation':
            for q in range(1, len(x)):
                if x[q] @ x[q - 1] < 0: x[q] = -x[q]
        hasil[i, macam] = x
    gerak[nama] = (t - awal, hasil); print(f"{an['name']} -> {nama}: {lama:.2f} detik")

# Jari dan tulang yang tidak pernah bergerak cukup satu sikap.
acuan = next((k for k in ('diam', 'jalan', 'lari', 'sorak') if k in gerak), None); tetap = set()
for kunci in {k for _, h in gerak.values() for k in h}:
    i, macam = kunci; tulang = simpul[i]['name'].split(':')[-1]; dasar = gerak[acuan][1].get(kunci)
    if dasar is None: continue
    jari = any(tulang.startswith(f'{s}Hand{f}') for s in ('Left', 'Right') for f in ('Thumb', 'Index', 'Middle', 'Ring', 'Pinky'))
    diam = all(kunci in h and np.minimum(np.abs(h[kunci] - dasar[0]), np.abs(h[kunci] + dasar[0]) if macam == 'rotation' else np.inf).max() < 0.002 for _, h in gerak.values())
    simpul[i][macam] = dasar[0].tolist()
    if jari or diam: tetap.add(kunci)
animasi = []
for nama, (t, h) in gerak.items():
    waktu = tambah(t[:, None], 5126, 'SCALAR', batas=True); saluran, sampel = [], []
    for (i, macam), x in h.items():
        if (i, macam) in tetap: continue
        o = tambah(bulat(x, 32767), 5122, 'VEC4', True) if macam == 'rotation' else tambah(x, 5126, 'VEC3')
        sampel.append({'input': waktu, 'output': o}); saluran.append({'sampler': len(sampel) - 1, 'target': {'node': i, 'path': macam}})
    animasi.append({'name': nama, 'channels': saluran, 'samplers': sampel})

# ── Warna ──
warna = J['materials'][P['material']]['pbrMetallicRoughness']['baseColorTexture']['index']
sumber = J['images'][J['textures'][warna]['source']]; v = J['bufferViews'][sumber['bufferView']]
g = Image.open(io.BytesIO(B[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB').resize((SISI, SISI), Image.LANCZOS)
q = io.BytesIO(); g.save(q, 'WEBP', quality=MUTU, method=6); foto = simpan(q.getvalue())

akar = J['scenes'][J.get('scene', 0)]['nodes']
hasil = {
    'asset': {'version': '2.0', 'generator': 'kecilkan-glb.py'}, 'scene': 0, 'scenes': [{'nodes': akar}], 'nodes': simpul,
    'extensionsUsed': ['KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['KHR_mesh_quantization', 'EXT_texture_webp'],
    'meshes': [{'primitives': [{'attributes': titik, 'indices': sudut, 'material': 0}]}],
    'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
    'textures': [{'extensions': {'EXT_texture_webp': {'source': 0}}}], 'images': [{'bufferView': foto, 'mimeType': 'image/webp'}],
    'skins': [{'inverseBindMatrices': matriks, 'joints': K['joints']}], 'animations': animasi,
    'accessors': larik, 'bufferViews': potongan,
}
while len(data) % 4: data.append(0)
hasil['buffers'] = [{'byteLength': len(data)}]
j = json.dumps(hasil, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(keluar, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data))
print(f'{len(letak)} titik, {len(urut) // 3} segitiga, gambar {len(q.getvalue()) // 1024} KB, total {(28 + len(j) + len(data)) // 1024} KB (tadinya {len(isi) // 1024} KB)')
