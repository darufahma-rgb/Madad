/* Web Worker: menyusun musik Talqeeh Boardgame di luar utas utama. */
import { susun } from './monopoli-musik.js';

self.onmessage = ({ data: { id, musim } }) => {
  const { kiri, kanan } = susun(id, musim);
  self.postMessage({ id, musim, kiri, kanan }, [kiri.buffer, kanan.buffer]);
};
