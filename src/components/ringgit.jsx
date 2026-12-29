import React, { useEffect, useState } from 'react';
import { uiLang, t } from '../i18n.js';
import { muatKurs, ringgit } from '../kurs.js';

/* "≈ RM45" di samping harga Rupiah, hanya pada tampilan Bahasa Melayu (src/kurs.js). */
export const Ringgit = ({ n, className = '' }) => {
  const [rate, setRate] = useState(null);
  const melayu = uiLang() === 'ms';
  useEffect(() => {
    if (!melayu) return undefined;
    let hidup = true;
    muatKurs().then(r => { if (hidup) setRate(r); });
    return () => { hidup = false; };
  }, [melayu]);
  const teks = melayu ? ringgit(n, rate) : null;
  return teks ? <span className={`tabular-nums whitespace-nowrap ${className}`} data-ringgit title={t('Perkiraan. Bank atau Wise yang menentukan kurs akhirnya.')}>≈ {teks}</span> : null;
};

export default Ringgit;
