"""Menyiapkan sampul Talqeeh Boardgame dari dua gambar jadinya: python -I scripts/aset-monopoli/sampul.py lebar.webp tegak.webp

Hasilnya di public/assets/monopoli/:
  sampul-lebar, sampul-tegak   untuk halaman game dan halaman depan
  sampul-muat                  yang lebar tanpa logo dan kalimatnya, karena di sana letak batang loadingnya
  sampul-dadu                  dadunya saja, supaya bisa bergoyang di atas gambarnya
  sampul-jalur, sampul-lampu   daerah yang menyala: garis jalurnya, dan lampu serta jendelanya
Letak-letaknya diukur di gambar 1672 x 941. Sesudahnya naikkan VERSI di src/monopoli-lembar.js."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

TUJU = Path(__file__).resolve().parents[2] / 'public/assets/monopoli'
DADU = [(1030, 599), (1060, 601), (1080, 612), (1105, 637), (1130, 662), (1155, 687), (1169, 710), (1172, 730), (1170, 755), (1162, 777), (1147, 805), (1132, 827), (1107, 850), (1075, 875), (1040, 897), (1010, 915), (982, 921), (960, 919), (940, 904), (910, 872), (880, 842), (860, 820), (850, 795), (852, 762), (862, 725), (880, 690), (910, 660), (940, 641), (970, 626), (1000, 609)]
KOTAK = (840, 588, 1184, 932)   # potongan dadunya; dipakai juga di .mp-muat .goyang (monopoli-gaya.js)
TULISAN = [(28, 804, 130, 910), (1092, 842, 1664, 912)]


def bidang(ukuran, titik, lembut):
    k = 4
    m = Image.new('L', (ukuran[0] * k, ukuran[1] * k))
    ImageDraw.Draw(m).polygon([(x * k, y * k) for x, y in titik], fill=255)
    return m.resize(ukuran, Image.LANCZOS).filter(ImageFilter.GaussianBlur(lembut))


def tambal(a, kotak):
    """Tulisan yang terang diganti warna di sekelilingnya."""
    x0, y0, x1, y1 = kotak
    b = np.asarray(a.crop(kotak)).astype(np.float32)
    sekitar = np.asarray(a.crop(kotak).filter(ImageFilter.GaussianBlur(22))).astype(np.float32)
    beda = np.abs(b - sekitar).max(axis=2) > 26
    m = np.asarray(Image.fromarray((beda * 255).astype('uint8')).filter(ImageFilter.MaxFilter(9))) > 0
    m[0, :] = m[-1, :] = m[:, 0] = m[:, -1] = False
    b[m] = b[~m].mean(axis=0) if (~m).any() else b.mean(axis=(0, 1))
    for _ in range(900):
        t = b.copy()
        t[1:-1, 1:-1] = (b[:-2, 1:-1] + b[2:, 1:-1] + b[1:-1, :-2] + b[1:-1, 2:]) / 4
        b[m] = t[m]
    a.paste(Image.fromarray(b.clip(0, 255).astype('uint8')), (x0, y0))


def simpan(g, nama, q):
    g.save(TUJU / f'{nama}.webp', quality=q, method=6)
    print(nama, g.size, (TUJU / f'{nama}.webp').stat().st_size // 1024, 'KB')


lebar, tegak = (Image.open(f).convert('RGB') for f in sys.argv[1:3])
assert lebar.size == (1672, 941), 'letak dadu dan tulisannya diukur di 1672 x 941'
simpan(lebar, 'sampul-lebar', 80)
simpan(tegak, 'sampul-tegak', 80)

muat = lebar.copy()
for k in TULISAN:
    tambal(muat, k)
simpan(muat, 'sampul-muat', 74)

topeng = bidang(lebar.size, DADU, 0.9)
d = lebar.convert('RGBA')
d.putalpha(topeng)
simpan(d.crop(KOTAK), 'sampul-dadu', 88)

# Yang menyala: kuning dan terang. Dadunya tidak ikut.
r, g, b = (np.asarray(x).astype(np.float32) for x in lebar.split())
nyala = np.clip((np.minimum(r, g * 1.18) - 168) / 60, 0, 1) * np.clip((r - b - 62) / 60, 0, 1)
nyala *= 1 - np.asarray(topeng.filter(ImageFilter.MaxFilter(9))).astype(np.float32) / 255
y, x = np.mgrid[0:941, 0:1672]


def daerah(titik):
    return np.asarray(bidang(lebar.size, titik, 5)).astype(np.float32) / 255


JALUR = daerah([(380, 742), (560, 716), (700, 782), (858, 802), (846, 700), (1100, 640), (1240, 590), (1040, 556), (820, 548), (820, 528), (1230, 520), (1400, 535), (1410, 590), (1250, 640), (1480, 640), (1482, 735), (1360, 742), (1150, 800), (1040, 900), (1290, 941), (560, 941), (400, 845)])
LAMPU = np.maximum(daerah([(1108, 20), (1300, 40), (1300, 190), (1108, 190)]), daerah([(0, 700), (70, 690), (160, 715), (160, 815), (0, 815)]))
LAMPU = np.maximum(LAMPU, daerah([(1250, 255), (1672, 230), (1672, 370), (1400, 372), (1250, 380)]))
LAMPU = np.maximum(LAMPU, daerah([(700, 90), (1140, 90), (1140, 230), (700, 290)]))
for nama, m in (('sampul-jalur', JALUR), ('sampul-lampu', LAMPU)):
    a = Image.fromarray((nyala * m * 255).astype('uint8'))
    a = ImageChops.lighter(a, a.filter(ImageFilter.GaussianBlur(7)).point(lambda v: min(255, int(v * 1.1)))).resize((836, 470), Image.LANCZOS)
    p = Image.new('RGBA', a.size, (255, 214, 92, 0))
    p.putalpha(a)
    simpan(p, nama, 70)
