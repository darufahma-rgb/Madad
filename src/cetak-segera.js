/* Skrip untuk jendela cetak: buka kotak cetak setelah gambar & huruf termuat.
   Isinya harus tetap: browser hanya menjalankannya karena sidik isinya terdaftar di scripts/izin-skrip.mjs. */
export const CETAK_SEGERA = '<script>window.onload=function(){setTimeout(function(){window.print()},600)}</script>';
