"""Beri rangka dan gerakan pada karakter Meshy yang masih berpose T (GLB, satu bagian, bergambar), untuk bidak Talqeeh Boardgame.

  python -I scripts/aset-monopoli/rangkai-glb.py masuk.glb rangka.glb
  python -I scripts/aset-monopoli/kecilkan-glb.py rangka.glb public/assets/monopoli/tokoh3d/mulazim-putra.glb

Modelnya harus tegak, menghadap +z, kedua tangan terentang lurus ke samping. Bahu dan tebal lengannya diukur dari modelnya,
sendi lain (S) dihitung dari tinggi badan; geser dengan --leher=0.70 dan seterusnya kalau proporsinya beda. Gerakannya: idle, walk, cheer."""
import json, struct, sys
import numpy as np

masuk, keluar = [a for a in sys.argv[1:] if not a.startswith('--')][:2]
# Tinggi sendi (0 telapak, 1 pucuk kepala) dan jarak ke samping, semuanya terhadap tinggi badan.
S = {'leher': 0.70, 'bahu': 0.625, 'pinggul': 0.385, 'lutut': 0.235, 'ketiak': 0.10, 'siku': 0.215, 'tungkai': 0.06, 'lengan': 0.065}
GESER = {k: float(v) for k, v in (a[2:].split('=') for a in sys.argv[1:] if a.startswith('--'))}

isi = open(masuk, 'rb').read(); assert isi[:4] == b'glTF', 'bukan berkas GLB'
n = struct.unpack('<I', isi[12:16])[0]; J, B = json.loads(isi[20:20 + n]), isi[28 + n:]
P = J['meshes'][0]['primitives']; assert len(J['meshes']) == 1 and len(P) == 1 and not J.get('skins'), 'harus satu bagian dan belum berangka'; P = P[0]


def ambil(i, jenis={5123: '<u2', 5125: '<u4', 5126: '<f4'}, lebar={'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}):
    a = J['accessors'][i]; v = J['bufferViews'][a['bufferView']]; c = lebar[a['type']]; assert not v.get('byteStride')
    return np.frombuffer(B, jenis[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)


L = ambil(P['attributes']['POSITION']).astype('f8'); N = ambil(P['attributes']['NORMAL']).astype('f8'); UV = ambil(P['attributes']['TEXCOORD_0']); U = ambil(P['indices']).ravel()
x = J['nodes'][next(i for i, q in enumerate(J['nodes']) if 'mesh' in q)]; assert not any(k in x for k in ('matrix', 'rotation', 'scale')), 'putaran simpulnya harus dibakukan dulu'
bawah, tinggi = L[:, 1].min(), np.ptp(L[:, 1]); L = (L - [(L[:, 0].min() + L[:, 0].max()) / 2, bawah, 0]) / tinggi   # tinggi badan = 1
X, Y, Z = L.T
# Bahu setinggi pertengahan pergelangan tangan. Tebal lengan sampai tepi bawah lengan bajunya (jubah lengannya lebar), dan
# leher sedikit di atas pundak.
jauh = np.abs(X); ujung = jauh.max(); tangan = jauh > ujung - 0.09; lengan_baju = (jauh > 0.22) & (Y > 0.42)
S['bahu'] = float((Y[tangan].min() + Y[tangan].max()) / 2); S['lengan'] = max(0.05, S['bahu'] - float(Y[lengan_baju].min()) + 0.012); S['leher'] = S['bahu'] + 0.075; S['siku'] = S['ketiak'] + (ujung - S['ketiak']) * 0.36
S.update(GESER); print(' '.join(f'{k}={v:.3f}' for k, v in S.items()))
lebur = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1)); badan_z = float(np.median(Z[(np.abs(X) < 0.08) & (Y > S['pinggul']) & (Y < S['bahu'])]))

# ── Tulang ── semuanya sejajar sumbu dunia waktu berpose T.
TULANG = [('Hips', None, (0, S['pinggul'], badan_z)), ('Spine', 0, (0, S['pinggul'] + 0.06, badan_z)), ('Head', 1, (0, S['leher'], badan_z))]
for nama, s in (('Left', 1), ('Right', -1)):
    k = len(TULANG); TULANG += [(f'{nama}Arm', 1, (s * S['ketiak'], S['bahu'], badan_z)), (f'{nama}ForeArm', k, (s * S['siku'], S['bahu'], badan_z)), (f'{nama}UpLeg', 0, (s * S['tungkai'], S['pinggul'], badan_z)), (f'{nama}Leg', k + 2, (s * S['tungkai'], S['lutut'], badan_z))]
NO = {t[0]: i for i, t in enumerate(TULANG)}; letak = np.array([t[2] for t in TULANG], 'f8')

# ── Bagian lepas ── Sepatu, tas, dan ujung syal biasanya terpisah dari badan; masing-masing ikut satu tulang supaya tidak melar.
_, sama = np.unique(np.round(L, 5), axis=0, return_inverse=True); sama = sama.ravel(); segi = sama[U].reshape(-1, 3); pulau = np.arange(sama.max() + 1)
while True:
    kecil = pulau[segi].min(1); baru = pulau.copy()
    for k in range(3): np.minimum.at(baru, segi[:, k], kecil)
    baru = baru[baru]
    if (baru == pulau).all(): break
    pulau = baru
pulau = pulau[sama]; sepatu, tempelan = np.zeros(len(L)), np.zeros(len(L), bool); utama = np.bincount(pulau).argmax()
for i in np.unique(pulau):
    m = pulau == i
    if i == utama: continue
    if Y[m].max() < S['lutut']: sepatu[m] = 1
    elif Y[m].max() < S['leher'] and np.abs(X[m]).max() < S['ketiak'] + 0.08: tempelan |= m

# ── Bobot ──
w = np.zeros((len(L), len(TULANG))); kepala = lebur(S['leher'] - 0.012, S['leher'] + 0.018, Y); sisa = 1 - kepala; w[:, NO['Head']] = kepala
pita = lebur(S['bahu'] - S['lengan'] - 0.025, S['bahu'] - S['lengan'], Y)
for nama, s in (('Left', 1), ('Right', -1)):
    a = sisa * lebur(S['ketiak'] - 0.022, S['ketiak'] + 0.028, s * X) * pita * ~tempelan; e = lebur(S['siku'] - 0.03, S['siku'] + 0.03, s * X); w[:, NO[f'{nama}Arm']] = a * (1 - e); w[:, NO[f'{nama}ForeArm']] = a * e
sisa = np.clip(1 - w.sum(1), 0, 1); tubuh = np.maximum(lebur(S['pinggul'] - 0.01, S['pinggul'] + 0.09, Y), tempelan); w[:, NO['Spine']] = sisa * tubuh; sisa = sisa * (1 - tubuh)
# Jubah ikut paha masing-masing sisi, lebih lepas di tengah; sepatu ikut betis sepenuhnya.
kaki = lebur(S['pinggul'] + 0.0, S['pinggul'] - 0.2, Y) * 0.86; kaki = kaki + (1 - kaki) * sepatu
kiri = lebur(-0.075, 0.075, X) * (1 - sepatu) + (X > 0) * sepatu
for nama, b in (('Left', kiri), ('Right', 1 - kiri)):
    w[:, NO[f'{nama}UpLeg']] = sisa * kaki * b * (1 - sepatu); w[:, NO[f'{nama}Leg']] = sisa * kaki * b * sepatu
w[:, NO['Hips']] += sisa * (1 - kaki); urut = np.argsort(-w, 1)[:, :4]; bobot = np.take_along_axis(w, urut, 1); bobot /= bobot.sum(1, keepdims=True)

# ── Gerakan ──
sin, pi = np.sin, np.pi
q = lambda sumbu, a: np.stack([sin(a / 2) if k == sumbu else np.zeros_like(a) for k in range(3)] + [np.cos(a / 2)], -1)


def kali(*d):
    h = d[0]
    for b in d[1:]:
        ax, ay, az, aw = h.T; bx, by, bz, bw = b.T
        h = np.stack([aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz], -1)
    return h


def lengan(s, turun, ayun, tekuk):   # turun dari pose T; ayun ke depan (+); siku menekuk ke depan
    return kali(q(0, -ayun), q(2, -s * turun)), q(1, -s * tekuk)


def gerakan(nama, lama, f):
    t = np.linspace(0, lama, round(lama * 24) + 1); return nama, t, f(t / lama * 2 * pi, np.ones_like(t))


def diam(a, o):
    r = {'Spine': q(0, 0.02 * sin(a)), 'Head': kali(q(1, 0.09 * sin(a)), q(0, 0.03 * sin(a + 1)), q(2, 0.03 * sin(a)))}
    for nama, s in (('Left', 1), ('Right', -1)): r[f'{nama}Arm'], r[f'{nama}ForeArm'] = lengan(s, 1.25 * o + 0.03 * sin(a), 0.1 * o, 0.42 * o + 0.03 * sin(a + 0.6))
    return r, np.stack([0 * a, 0.004 * sin(a), 0 * a], -1)


def jalan(a, o):
    r = {'Spine': kali(q(1, 0.12 * sin(a)), q(0, 0.05 * o)), 'Head': kali(q(1, -0.1 * sin(a)), q(2, 0.04 * sin(a))), 'Hips': q(2, 0.03 * sin(a))}
    for nama, s in (('Left', 1), ('Right', -1)):
        r[f'{nama}Arm'], r[f'{nama}ForeArm'] = lengan(s, 1.22 * o, -s * 0.55 * sin(a), 0.55 * o); r[f'{nama}UpLeg'] = q(0, -s * 0.48 * sin(a)); r[f'{nama}Leg'] = q(0, 0.5 * np.maximum(0, sin(a + (0 if s < 0 else pi) + 1.9)))
    return r, np.stack([0 * a, 0.012 * np.abs(np.cos(a)), 0 * a], -1)


def sorak(a, o):
    u = a / (2 * pi); k = np.clip(u / 0.16, 0, 1) * np.clip((1 - u) / 0.16, 0, 1); k = k * k * (3 - 2 * k); g = sin(a * 3)
    r = {'Spine': kali(q(0, -0.1 * k), q(2, 0.06 * k * g)), 'Head': kali(q(0, -0.16 * k), q(2, -0.08 * k * g))}
    for nama, s in (('Left', 1), ('Right', -1)): r[f'{nama}Arm'], r[f'{nama}ForeArm'] = lengan(s, 1.25 * (1 - k) - 0.82 * k + 0.12 * k * g, 0.1 * (1 - k) + 0.1 * k, 0.42 * (1 - k) + 0.3 * k); r[f'{nama}Leg'] = q(0, 0.35 * k * np.abs(sin(a * 1.5)))
    return r, np.stack([0 * a, 0.075 * k * np.abs(sin(a * 1.5)), 0 * a], -1)


# ── Simpan ──
data, potongan, larik = bytearray(), [], []


def tambah(v, kode, jenis, tipe, batas=False):
    v = np.asarray(v).astype(jenis)
    while len(data) % 4: data.append(0)
    potongan.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': v.nbytes}); data.extend(v.tobytes()); a = {'bufferView': len(potongan) - 1, 'componentType': kode, 'count': len(v), 'type': tipe}
    if batas: a['min'], a['max'] = v.min(0).tolist(), v.max(0).tolist()
    larik.append(a); return len(larik) - 1


titik = {'POSITION': tambah(L, 5126, '<f4', 'VEC3', True), 'NORMAL': tambah(N, 5126, '<f4', 'VEC3'), 'TEXCOORD_0': tambah(UV, 5126, '<f4', 'VEC2'), 'JOINTS_0': tambah(urut, 5121, 'u1', 'VEC4'), 'WEIGHTS_0': tambah(bobot, 5126, '<f4', 'VEC4')}
sudut = tambah(U[:, None], 5125, '<u4', 'SCALAR'); balik = np.tile(np.eye(4), (len(TULANG), 1, 1)); balik[:, 3, :3] = -letak; ibm = tambah(balik.reshape(-1, 16), 5126, '<f4', 'MAT4')
simpul = [{'name': nama, 'translation': (letak[i] - (letak[induk] if induk is not None else 0)).tolist(), 'children': [k for k, t in enumerate(TULANG) if t[1] == i]} for i, (nama, induk, _) in enumerate(TULANG)]
for s in simpul:
    if not s['children']: del s['children']
simpul.append({'name': 'Badan', 'mesh': 0, 'skin': 0}); animasi = []
for nama, t, (putaran, geser) in (gerakan('idle', 2.4, diam), gerakan('walk', 0.9, jalan), gerakan('cheer', 2.0, sorak)):
    waktu = tambah(t[:, None], 5126, '<f4', 'SCALAR', True); saluran, sampel = [], []
    for tulang in NO:   # semua tulang ditulis supaya sikap gerakan sebelumnya tidak tersisa
        sampel.append({'input': waktu, 'output': tambah(putaran.get(tulang, np.tile([0, 0, 0, 1.0], (len(t), 1))), 5126, '<f4', 'VEC4')}); saluran.append({'sampler': len(sampel) - 1, 'target': {'node': NO[tulang], 'path': 'rotation'}})
    sampel.append({'input': waktu, 'output': tambah(geser + letak[0], 5126, '<f4', 'VEC3')}); saluran.append({'sampler': len(sampel) - 1, 'target': {'node': 0, 'path': 'translation'}}); animasi.append({'name': nama, 'channels': saluran, 'samplers': sampel})
m = J['materials'][P['material']]; v = J['bufferViews'][J['images'][J['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['bufferView']]; foto = B[v.get('byteOffset', 0):][:v['byteLength']]
while len(data) % 4: data.append(0)
potongan.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(foto)}); data.extend(foto)
while len(data) % 4: data.append(0)
hasil = {'asset': {'version': '2.0', 'generator': 'rangkai-glb.py'}, 'scene': 0, 'scenes': [{'nodes': [0, len(simpul) - 1]}], 'nodes': simpul, 'meshes': [{'primitives': [{'attributes': titik, 'indices': sudut, 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
         'textures': [{'source': 0}], 'images': [{'bufferView': len(potongan) - 1, 'mimeType': J['images'][0]['mimeType']}], 'skins': [{'inverseBindMatrices': ibm, 'joints': list(range(len(TULANG)))}], 'animations': animasi, 'accessors': larik, 'bufferViews': potongan, 'buffers': [{'byteLength': len(data)}]}
j = json.dumps(hasil, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(keluar, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(data)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(data), b'BIN\0') + bytes(data)); print(f'{len(L)} titik, {len(TULANG)} tulang, 3 gerakan')
