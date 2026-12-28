"""Menyusun seruan amiyah Talqeeh Boardgame.

Pakai: python -I scripts/aset-monopoli/suara.py <folder berisi putra.mp3 dan putri.mp3>
Rekamannya dibuat dengan ElevenLabs (suara Mesir "Anas" dan "Nesma"), satu rekaman berisi semua seruan dengan jeda di antaranya.
Tiap seruan dipotong di jedanya, disamakan kerasnya, lalu disusun lagi berjarak tetap ke public/assets/monopoli/suara/.
Letak potongannya ditulis ke src/monopoli-ucap-potongan.js.
"""
import pathlib
import subprocess
import sys

import numpy as np

LAJU = 44100
AKAR = pathlib.Path(__file__).resolve().parents[2]
JARAK = 0.35      # detik hening antar seruan; menampung selisih awal MP3 di tiap peramban
KERAS = 0.126     # RMS bagian yang berbunyi, sekitar -18 dBFS
PUNCAK = 0.8

# Perkiraan [awal, akhir] tiap seruan di rekamannya, dari catatan waktu per kata.
WAKTU = {
    'putra': dict(yalla=(0, .64), kaman=(1.147, 1.76), bravo=(2.16, 2.72), maalesh=(3.093, 3.76), mabruk=(4.08, 4.56), nawwartuna=(4.853, 5.6), ghali=(5.973, 6.72), ehda=(7.093, 7.52),
                  balak=(7.813, 8.48), khusara=(8.827, 9.6), kisibna=(10.187, 10.56), imtihan=(10.907, 11.76), salam=(12.107, 12.96), gamid=(13.467, 13.96), ahlan=(14.133, 14.96), istanna=(15.36, 16.24)),
    'putri': dict(yalla=(0, .72), kaman=(1.013, 1.6), bravo=(2.08, 2.64), maalesh=(2.933, 3.6), mabruk=(4, 4.56), nawwartuna=(4.853, 5.68), ghali=(6, 6.8), ehda=(7.093, 7.6),
                  balak=(7.813, 8.56), khusara=(8.853, 9.68), kisibna=(10.107, 10.48), salam=(10.72, 11.6), gamid=(12.16, 12.68), ahlan=(12.853, 13.8), istanna=(14.08, 15.04)),
}


def baca(berkas):
    mentah = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(berkas), '-ac', '1', '-ar', str(LAJU), '-f', 'f32le', '-'], check=True, capture_output=True).stdout
    return np.frombuffer(mentah, dtype=np.float32).copy()


def keras(x, jendela=0.01):
    n = int(LAJU * jendela)
    y = x[:len(x) // n * n].reshape(-1, n)
    return np.sqrt((y ** 2).mean(axis=1)), jendela


def tengah_hening(e, j, dari, sampai):
    """Titik tengah jeda terpanjang di antara dua seruan."""
    a, b = max(0, int(dari / j)), min(len(e), int(sampai / j))
    batas, terbaik, mulai = 10 ** (-38 / 20), (0, a), None
    for i in range(a, b + 1):
        diam = i < b and e[i] < batas
        if diam and mulai is None:
            mulai = i
        if not diam and mulai is not None:
            terbaik = max(terbaik, (i - mulai, mulai))
            mulai = None
    if terbaik[0] * j < 0.15:
        raise SystemExit(f'jeda di {dari:.2f}-{sampai:.2f} terlalu pendek')
    return (terbaik[1] + terbaik[0] / 2) * j


def susun(nama, sumber):
    x = baca(sumber / f'{nama}.mp3')
    e, j = keras(x)
    w = list(WAKTU[nama].items())
    batas = [0.0] + [tengah_hening(e, j, w[i][1][1] - 0.2, w[i + 1][1][0] + 0.2) for i in range(len(w) - 1)] + [len(x) / LAJU]
    hasil, letak, kini = [], {}, JARAK
    hasil.append(np.zeros(int(JARAK * LAJU), np.float32))
    for i, (kata, _) in enumerate(w):
        y = x[int(batas[i] * LAJU):int(batas[i + 1] * LAJU)]
        ey, _ = keras(y)
        ada = np.flatnonzero(ey > max(ey.max() * 10 ** (-34 / 20), 10 ** (-58 / 20)))   # ikut keras seruannya, supaya ujung kata yang pelan tidak hilang
        y = y[max(0, int((ada[0] * j - 0.02) * LAJU)):int((ada[-1] * j + 0.07) * LAJU)].copy()
        ey, _ = keras(y)
        naik = min(KERAS / np.sqrt((ey[ey > 0.02] ** 2).mean()), PUNCAK / np.abs(y).max())
        y *= naik
        a, b = int(0.008 * LAJU), int(0.04 * LAJU)
        y[:a] *= np.linspace(0, 1, a)
        y[-b:] *= np.linspace(1, 0, b)
        letak[kata] = [round(kini - 0.02, 3), round(len(y) / LAJU + 0.09, 3)]
        jeda = np.zeros(int(JARAK * LAJU), np.float32)
        hasil += [y, jeda]
        kini += (len(y) + len(jeda)) / LAJU
        print(f'{nama:6}{kata:11} {batas[i]:6.2f}-{batas[i + 1]:5.2f}  panjang {len(y) / LAJU:.2f}s  puncak {np.abs(y).max():.2f}  naik {naik:.2f}x')
    keluar = AKAR / 'public/assets/monopoli/suara' / f'{nama}.mp3'
    keluar.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(LAJU), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', str(keluar)], input=np.concatenate(hasil).astype(np.float32).tobytes(), check=True)
    print(f'{keluar.name}: {keluar.stat().st_size / 1024:.0f} KB')
    return letak


if __name__ == '__main__':
    sumber = pathlib.Path(sys.argv[1])
    baris = [f"  {n}: {{ " + ', '.join(f'{k}: [{a}, {b}]' for k, (a, b) in susun(n, sumber).items()) + ' },' for n in WAKTU]
    (AKAR / 'src/monopoli-ucap-potongan.js').write_text('/* Dibuat oleh scripts/aset-monopoli/suara.py: [detik mulai, panjang] tiap seruan di berkas suaranya. */\nexport const POTONGAN = {\n' + '\n'.join(baris) + '\n};\n', encoding='utf-8', newline='\n')
