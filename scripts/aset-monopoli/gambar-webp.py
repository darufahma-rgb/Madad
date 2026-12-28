"""Kecilkan gambar dari stdin jadi WebP persegi di stdout: gambar-webp.py sisi mutu. Dipakai bangunan-glb.mjs."""
import io, sys
from PIL import Image

sisi, mutu = map(int, sys.argv[1:3])
q = io.BytesIO(); Image.open(io.BytesIO(sys.stdin.buffer.read())).convert('RGB').resize((sisi, sisi), Image.LANCZOS).save(q, 'WEBP', quality=mutu, method=6)
sys.stdout.buffer.write(q.getvalue())
