"""Memampatkan satu lembar gambar PNG jadi WebP. Dipanggil cetak.mjs:  python -I lembar.py masukan.png keluaran.webp
Warna tepi gambarnya dilebarkan dulu ke bagian bening supaya tidak muncul garis gelap saat dikecilkan di papan 3D."""
import os, sys
import numpy as np
from PIL import Image

masuk, keluar = sys.argv[1:3]
a = np.asarray(Image.open(masuk).convert('RGBA')).astype(float); w = a[..., :3] * (a[..., 3:] > 24); b = (a[..., 3:] > 24).astype(float)
for _ in range(5):
    k = lambda q: sum(np.roll(np.roll(q, i, 0), j, 1) for i in (-1, 0, 1) for j in (-1, 0, 1)); n = k(b); isi = (b == 0) & (n > 0); w = np.where(isi, k(w) / np.maximum(n, 1), w); b = np.where(isi, 1, b)
a[..., :3] = w; Image.fromarray(a.astype('uint8')).save(keluar, quality=82, method=6, exact=True); print(f'{a.shape[1]}x{a.shape[0]}, {os.path.getsize(keluar) // 1024} KB')
