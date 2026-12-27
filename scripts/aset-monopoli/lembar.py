"""Merakit lembar gambar Talqeeh Boardgame di public/assets/monopoli/ dari gambar sumbernya di folder sumber/.
Sumbernya enam lembar gambar 3D hasil generate (karakter, rumah, kota, tempat wisata, ikon) berlatar abu-abu polos.
Cara pakai, dari folder proyek:  python -I scripts/aset-monopoli/lembar.py
Isi dan ukuran tiap lembar mengikuti LEMBAR di src/monopoli-lembar.js. Sesudah isinya berubah, naikkan VERSI di sana.
Sampul dan gambar map dicetak terpisah lewat cetak.mjs, sesudah lembar ini jadi."""
import json, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SINI = os.path.dirname(os.path.abspath(__file__)); AKAR = os.path.dirname(os.path.dirname(SINI)); HASIL = os.path.join(AKAR, 'public', 'assets', 'monopoli')
# [nomor berkas, kolom, baris, isi dari kiri atas]
SUMBER = [
    (1, 3, 2, 'nawar-putra bahts-putri ramah-putra juragan-putri ketua-putra kesayangan-putri'),
    (2, 3, 2, 'nawar-putri bahts-putra ramah-putri juragan-putra ketua-putri kesayangan-putra'),
    (3, 4, 2, 'rumah1 rumah2 rumah3 markaz masjid piramida menara felucca'),
    (4, 4, 3, 'azhar kampus kbri pasar flat1 flat2 taman benteng tramco perpus kurma tower'),
    (5, 4, 4, 'sphinx kuil obelisk nubia tenda unta oasis gunung balon bendungan payung mercusuar qaitbay abbas jembatan perpusalex'),
    (6, 6, 5, 'pohon0 pohon1 pohon2 pohon3 pohon4 pohon5 uang kantong kitab buku teko kunci toa paket ransel kompas berkas celengan karneh fanus piala kejutan peta bantuan dadu izin kartu syuun daurah duktur'),
]
G = {}

def latar(a, tanda):
    """Warna latar di tiap titik: bidang lengkung yang paling pas dengan titik-titik latar."""
    h, w, _ = a.shape; y, x = np.mgrid[0:h, 0:w]; x = x / w - .5; y = y / h - .5
    f = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1); t = np.flatnonzero(tanda)[::97]
    k, *_ = np.linalg.lstsq(f.reshape(-1, 6)[t], a.reshape(-1, 3)[t], rcond=None); return f @ k

def potong(no, kolom, baris, isi):
    a = np.asarray(Image.open(os.path.join(SINI, 'sumber', f'{no}.webp')).convert('RGB')).astype(float); h, w, _ = a.shape
    tengah = np.median(np.concatenate([a[4], a[-5], a[:, 4], a[:, -5]]), 0); B = latar(a, np.abs(a - tengah).max(-1) < 14); beda = np.abs(a - B).max(-1)
    m = Image.fromarray(np.where(beda < 11, 0, 255).astype('uint8'))
    for x, y in [(x, y) for x in range(2, w, 40) for y in (2, h - 3)] + [(x, y) for y in range(2, h, 40) for x in (2, w - 3)]:
        if m.getpixel((x, y)) == 0: ImageDraw.floodfill(m, (x, y), 128)
    luar = np.array(m) == 128
    # Lubang di dalam benda yang warnanya persis latar: sela kaki, rangka menara, daun.
    lubang = np.array(Image.fromarray((((beda < 5) & ~luar) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.MaxFilter(5))) > 0
    keras = luar | lubang; dekat = np.array(Image.fromarray((keras * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5))) > 0
    al = np.where(keras, 0, np.where(dekat, np.clip((beda - 6) / 60, 0, 1), 1))[..., None]
    # Tepinya dikikis sedikit supaya sisa warna latar tidak jadi titik-titik putih; karakter lebih banyak daripada bangunan.
    kikis = np.asarray(Image.fromarray((al[..., 0] * 255).astype('uint8')).filter(ImageFilter.MinFilter(3 if no > 2 else 5)).filter(ImageFilter.GaussianBlur(.7))).astype(float) / 255; al = np.minimum(al, (kikis if no < 3 else (kikis + al[..., 0]) / 2)[..., None])
    rgba = np.dstack([np.clip(np.where(al > .05, (a - (1 - al) * B) / np.maximum(al, .05), a), 0, 255), al * 255]).astype('uint8'); penuh = al[..., 0] > .3
    def garis(jumlah, n, L):   # garis potong di sela kosong terdekat dari kisi
        g = [0]
        for i in range(1, n): p = int(L * i / n); r = int(L / n * .3); s = jumlah[p - r:p + r]; k = np.flatnonzero(s == s.min()); g.append(p - r + int(k[np.argmin(np.abs(k - r))]))
        return g + [L]
    gy = garis(penuh.sum(1), baris, h)
    for j in range(baris):
        gx = garis(penuh[gy[j]:gy[j + 1]].sum(0), kolom, w)
        for i in range(kolom):
            q = rgba[gy[j]:gy[j + 1], gx[i]:gx[i + 1]]; ys, xs = np.nonzero(q[..., 3] > 60); G[isi[j * kolom + i]] = Image.fromarray(q[ys.min():ys.max() + 1, xs.min():xs.max() + 1])

for no, k, b, isi in SUMBER: potong(no, k, b, isi.split())

def skala(g, s): return g.resize((max(1, round(g.width * s)), max(1, round(g.height * s))), Image.LANCZOS)
def muat(g, s): return skala(g, s / max(g.size))
def kelabu(g, n=.92): a = np.asarray(g).astype(float); t = a[..., :3] @ [.3, .59, .11]; a[..., :3] = (a[..., :3] * (1 - n) + t[..., None] * n) * .82; return Image.fromarray(a.astype('uint8'))

# ── Yang digambar di sini: logo, tombol suara, dan keping ganjil genap ──
def bening(n=640): c = Image.new('RGBA', (n, n)); return c, ImageDraw.Draw(c)
def bulat(d, x, y, r, w): d.ellipse([x - r, y - r, x + r, y + r], fill=w)
def lambang():
    c, d = bening(); bulat(d, 320, 330, 306, '#8a5a06'); bulat(d, 320, 316, 306, '#ffc322'); bulat(d, 320, 316, 272, '#0a3d2b'); bulat(d, 320, 322, 264, '#12805a')
    k = Image.new('RGBA', c.size); ImageDraw.Draw(k).ellipse([110, 74, 530, 330], fill=(255, 255, 255, 46)); c.alpha_composite(k.filter(ImageFilter.GaussianBlur(26)))
    g = Image.open(os.path.join(AKAR, 'public', 'assets', 'talqeeh-logo.png')).convert('RGBA'); g = g.crop(g.getbbox()); g = muat(g, 372); b = Image.new('RGBA', c.size); b.paste((4, 40, 28, 150), (320 - g.width // 2, 326 - g.height // 2), g.getchannel('A')); c.alpha_composite(b.filter(ImageFilter.GaussianBlur(5))); c.alpha_composite(g, (320 - g.width // 2, 314 - g.height // 2)); return c
def timbul(buat):
    """Bentuk rata diberi sisi bawah gelap dan kilau, supaya senada dengan ikon lain."""
    c, d = bening(); buat(d, 0); a = np.asarray(c).astype(float); y = np.linspace(1.12, .84, 640)[:, None, None]; a[..., :3] = np.clip(a[..., :3] * y, 0, 255); muka = Image.fromarray(a.astype('uint8'))
    b = np.asarray(c).astype(float).copy(); b[..., :3] *= .55; dasar = Image.fromarray(b.astype('uint8')); h = Image.new('RGBA', c.size)
    for i in range(30, 0, -3): h.alpha_composite(dasar.crop((0, 0, 640, 640 - i)), (0, i))
    h.alpha_composite(muka); return h
def suara(diam):
    def f(d, _):
        w = '#93a6b4' if diam else '#2f9bf0'; d.rounded_rectangle([50, 220, 200, 400], 34, fill=w); d.polygon([(170, 235), (340, 90), (340, 530), (170, 385)], fill=w); d.rounded_rectangle([310, 80, 352, 540], 21, fill=w)
        if diam:
            for p in ([(420, 220), (600, 400)], [(600, 220), (420, 400)]): d.line(p, fill='#ef4146', width=52); [bulat(d, *q, 26, '#ef4146') for q in p]
        else:
            for r in (110, 210): d.arc([330 - r, 310 - r, 330 + r, 310 + r], -46, 46, fill='#ffc322', width=46)
    return timbul(f)
def musik(d, _):
    w = '#17a56b'; d.rounded_rectangle([210, 110, 262, 500], 20, fill=w); d.rounded_rectangle([488, 60, 540, 450], 20, fill=w); d.polygon([(210, 110), (540, 50), (540, 170), (210, 230)], fill=w); d.ellipse([90, 420, 262, 560], fill=w); d.ellipse([368, 370, 540, 510], fill=w)
def pihak(d, _):
    bulat(d, 210, 380, 190, '#ff8a2a'); bulat(d, 210, 380, 150, '#ffa14d'); bulat(d, 210, 380, 44, '#ffffff'); bulat(d, 440, 210, 180, '#1f86e0'); bulat(d, 440, 210, 142, '#46a4f2'); [bulat(d, x, y, 40, '#ffffff') for x, y in ((390, 260), (490, 160))]
def terpotong(c): return c.crop(c.getbbox())
G.update(lambang=lambang(), suara=terpotong(suara(False)), bisu=terpotong(suara(True)), musik=terpotong(timbul(musik)), pihak=terpotong(timbul(pihak)))

# ── Kepala karakter dan Duktur untuk foto kecil ──
def kepala(g, bagian=.5):
    a = np.asarray(g)[..., 3] > 60; h = g.height; s = int(h * bagian); x = np.nonzero(a[: int(h * .16)])[1].mean(); c = Image.new('RGBA', (s, s)); c.paste(g, (int(s / 2 - x), int(h * .015))); return c

# Nama ikon yang gambarnya memakai gambar lain.
SAMA = dict(mulai='lambang', kubah='azhar', nil='felucca', museum='kbri', wisma='flat2', flat='flat1', perpus='perpus', rumah='rumah2', menara='masjid')
SAMA_KOTA = {}
# Gambar kartu Kejutan: [gambar, x, y, besar, putar, kelabu] dari kotak 240.
KARTU = dict(
    beasiswa=[('uang', 92, 96, 150, -8, 0), ('kantong', 150, 158, 142, 6, 0)], iuran=[('uang', 160, 78, 116, 12, 0), ('celengan', 108, 144, 170, 0, 0)], catatan=[('buku', 160, 84, 126, 0, 0), ('kitab', 108, 160, 184, 0, 0)],
    macet=[('tramco', 152, 74, 128, 0, 0), ('tramco', 104, 150, 176, 0, 0)], menang=[('piala', 120, 120, 214, 0, 0)], izin=[('berkas', 104, 108, 178, 0, 0), ('izin', 176, 170, 116, 0, 0)],
    rendang=[('paket', 112, 124, 186, 0, 0), ('uang', 184, 186, 96, 0, 0)], laptop=[('ransel', 104, 112, 176, 0, 0), ('uang', 178, 182, 104, 0, 0)], karneh=[('karneh', 120, 124, 204, 0, 0)],
    padam=[('rumah1', 96, 142, 164, 0, 1), ('bantuan', 176, 86, 128, 14, 1)], bongkar=[('rumah2', 120, 124, 214, 13, 0)], ilmu=[('buku', 112, 146, 170, 0, 0), ('bantuan', 172, 74, 118, 10, 0)],
)
def kartu(n):
    c = Image.new('RGBA', (480, 480))
    for nama, x, y, s, r, k in KARTU[n]: g = muat(kelabu(G[nama]) if k else G[nama], s * 2).rotate(-r, Image.BICUBIC, expand=True); c.alpha_composite(g, (max(0, x * 2 - g.width // 2), max(0, y * 2 - g.height // 2)))
    return c

def sel(lembar, n, s):
    """Satu gambar di dalam sel `s` kali `s`."""
    c = Image.new('RGBA', (s, s))
    if lembar == 'muka': return muat(kepala(G['duktur'], .47) if n == 'duktur' else kepala(G[n]), s)
    if lembar == 'kartu': return muat(kartu(n), s)
    if lembar == 'merek' and n == 'wajah': return muat(kepala(G['duktur'], .47), s)
    if lembar == 'merek' and n == 'panen': n = 'pohon5'
    if lembar == 'tokoh': g = skala(G[n], s * .97 / 510)   # ukurannya sama untuk semua supaya tingginya tetap sebanding
    elif n.startswith('pohon') and lembar == 'merek': g = skala(G[n], s * .97 / 177)
    else: g = muat(G[SAMA.get(n, n) if lembar == 'ikon' else n], s * .97)
    if lembar in ('ikon', 'merek') and not n.startswith('pohon'): y = (s - g.height) // 2
    else: y = s - g.height - round(s * .01)   # kakinya di dasar sel
    c.paste(g, ((s - g.width) // 2, y)); return c

def simpan(nama, c, mutu):
    # Warna tepinya dilebarkan ke bagian bening supaya tidak muncul garis gelap saat dikecilkan di papan 3D.
    a = np.asarray(c).astype(float); w = a[..., :3] * (a[..., 3:] > 24); b = (a[..., 3:] > 24).astype(float)
    for _ in range(5):
        k = lambda q: sum(np.roll(np.roll(q, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); n = k(b); isi = (b == 0) & (n > 0); w = np.where(isi, k(w) / np.maximum(n, 1), w); b = np.where(isi, 1, b)
    a[..., :3] = w; f = os.path.join(HASIL, nama + '.webp'); Image.fromarray(a.astype('uint8')).save(f, quality=mutu, method=6, exact=True); print(f'{nama}: {c.width}x{c.height}, {os.path.getsize(f) // 1024} KB')

if __name__ == '__main__':
    L = json.loads(subprocess.run(['node', '--input-type=module', '-e', "import { LEMBAR } from './src/monopoli-lembar.js'; console.log(JSON.stringify(LEMBAR))"], cwd=AKAR, capture_output=True, check=True, text=True).stdout)
    for lembar, q in L.items():
        s, k, isi = q['sel'], q['kolom'], q['isi']; c = Image.new('RGBA', (k * s, -(-len(isi) // k) * s))
        for i, n in enumerate(isi): c.paste(sel(lembar, n, s), (i % k * s, i // k * s))
        simpan(lembar, c, 84)
