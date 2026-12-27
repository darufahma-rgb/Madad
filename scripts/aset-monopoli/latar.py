"""Latar lukisan lobi, perkenalan, dan juara untuk tiap map, dari satu gambar (latar.webp):  python -I scripts/aset-monopoli/latar.py
Map lain memakai potongan dan warna yang berbeda: gurun dari sisi piramidanya, Iskandariyah dari sisi tepi airnya."""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SINI = os.path.dirname(os.path.abspath(__file__)); TUJU = os.path.join(SINI, '..', '..', 'public', 'assets', 'monopoli')
asal = Image.open(os.path.join(SINI, 'latar.webp')).convert('RGB'); U = (1600, 900)
larik = lambda g: np.asarray(g).astype(float) / 255
gambar = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
terang = lambda a: (a * [.3, .59, .11]).sum(-1, keepdims=True)
jenuh = lambda a, k: terang(a) + (a - terang(a)) * k


def malam():
    a = larik(asal.resize(U, Image.LANCZOS)); y, x = np.mgrid[0:U[1], 0:U[0]] / U[1]
    langit = np.clip((.48 - y) / .2, 0, 1)[..., None]; l = terang(a)
    a = (l ** 1.25) * [.2, .5, .44] + a * [.12, .17, .15]; a = a * (1 - langit * .72) + np.array([.02, .13, .115]) * langit * .72
    cahaya = Image.new('RGB', U); d = ImageDraw.Draw(cahaya); r = np.random.default_rng(7)
    # Jendela dan lentera di kota sebelah kiri, di benteng, dan di pagar teras.
    for _ in range(150):
        px = r.integers(10, 700); py = r.integers(350 + int(px * .16), 520 - int(px * .06)); s = r.integers(1, 4); d.ellipse([px - s, py - s * 1.4, px + s, py + s * 1.4], fill=(255, int(r.integers(150, 200)), 70))
    for px in range(1170, 1430, 26): d.ellipse([px, 452, px + 4, 458], fill=(255, 180, 80))
    for px in (330, 640, 960, 1310): d.ellipse([px - 9, 655, px + 9, 681], fill=(255, 190, 90))
    c = larik(cahaya.filter(ImageFilter.GaussianBlur(1))) * .9 + larik(cahaya.filter(ImageFilter.GaussianBlur(14))) * 2.4 + larik(cahaya.filter(ImageFilter.GaussianBlur(46))) * 2
    b = Image.new('L', U); d = ImageDraw.Draw(b)
    for _ in range(170):
        px, py, s = r.integers(170, 1420), r.integers(8, 330), r.choice([.6, .6, .9, 1.4]); d.ellipse([px - s, py - s, px + s, py + s], fill=int(r.integers(90, 255)))
    bulan = Image.new('L', U); d = ImageDraw.Draw(bulan); d.ellipse([1272, 60, 1344, 132], fill=255); d.ellipse([1291, 49, 1361, 119], fill=0)
    bl = larik(bulan.filter(ImageFilter.GaussianBlur(.8)))[..., None]; pendar = larik(bulan.filter(ImageFilter.GaussianBlur(34)))[..., None]
    return a + c + larik(b)[..., None] * [.8, .95, .85] * .8 + bl * [1, .95, .76] + pendar * [.5, .6, .45]


def potong(kotak, balik=False):
    g = asal.crop(kotak).resize(U, Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6, 70, 2)); return larik(g.transpose(Image.FLIP_LEFT_RIGHT) if balik else g)


BUAT = {
    'kairo': lambda: larik(asal.resize(U, Image.LANCZOS)),
    'malam': malam,
    'gurun': lambda: jenuh(potong((880, 250, 1920, 835)), 1.02) * [1.06, .97, .84] + [.02, .008, 0],
    'iskandariyah': lambda: jenuh(potong((0, 118, 1040, 703), True), .74) * [.9, 1.0, 1.02] + [.0, .02, .03],
}
if __name__ == '__main__':
    for peta, buat in BUAT.items():
        f = os.path.join(TUJU, f'latar-{peta}.webp'); gambar(buat()).save(f, quality=80, method=6); print(peta, os.path.getsize(f) // 1024, 'KB')
