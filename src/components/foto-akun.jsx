import React, { useState, useEffect } from 'react';
import { ukuranFoto } from '../foto-google.js';

/* Lingkaran akun: foto Google kalau ada, huruf awal nama kalau tidak ada atau tautannya sudah mati.
   Huruf awalnya tetap di belakang selama foto dimuat, jadi tidak ada lingkaran kosong. */
export const FotoAkun = ({ name, foto, size = 36, className = '' }) => {
  const [gagal, setGagal] = useState(false);
  useEffect(() => { setGagal(false); }, [foto]);
  return (
    <span className={`relative inline-flex rounded-full items-center justify-center font-semibold text-emerald-100 flex-shrink-0 overflow-hidden ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4, background: 'rgba(62,207,142,0.18)', border: '1px solid rgba(62,207,142,0.35)' }}>
      {(name || 'T').charAt(0).toUpperCase()}
      {foto && !gagal && (
        <img src={ukuranFoto(foto, size)} alt="" width={size} height={size} loading="lazy" decoding="async" referrerPolicy="no-referrer"
          onError={() => setGagal(true)} className="absolute inset-0 w-full h-full object-cover" data-foto-akun/>
      )}
    </span>
  );
};
