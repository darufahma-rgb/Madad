import React, { useMemo } from 'react';
import { bacaKiri, talkhisHtml } from '../talkhis-doc.js';

/* Potongan materi yang berbentuk talkhis (markdown) ditampilkan rapi: judul, poin, dan tabel, bukan tanda mentahnya.
   Arah baca mengikuti seluruh materinya (source), supaya potongan tanpa judul pun tidak terbalik. */
const TeksTalkhis = ({ md, source, className = '' }) => {
  const ltr = useMemo(() => bacaKiri(source || md), [source, md]);
  const html = useMemo(() => talkhisHtml(md, undefined, { ltr }), [md, ltr]);
  return <div dir={ltr ? 'ltr' : 'rtl'} lang={ltr ? undefined : 'ar'} className={`tk-body ${className}`} data-teks-talkhis dangerouslySetInnerHTML={{ __html: html }}/>;
};

export default TeksTalkhis;
