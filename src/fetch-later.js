/* fetchLater: kiriman yang ditunda, tapi tetap berangkat walau halamannya keburu ditutup. Safari dan Firefox belum punya,
   jadi dibuatkan penggantinya (pola dari web.dev): dikirim saat waktunya habis atau saat halaman disembunyikan. */
globalThis.fetchLater ??= function fetchLater(url, init = {}) {
  let waktu, activated = false;
  const bersih = () => { document.removeEventListener('visibilitychange', kirim); clearTimeout(waktu); };
  function kirim() {
    if (!init.signal?.aborted) {
      const { activateAfter, signal, ...isi } = init;
      if ('keepalive' in Request.prototype || isi.method !== 'POST' || isi.headers) {
        Promise.resolve(fetch(url, { ...isi, keepalive: true })).catch(() => {});
        activated = true;
      } else activated = navigator.sendBeacon(url, isi.body);
    }
    bersih();
  }
  if (document.visibilityState === 'hidden') queueMicrotask(kirim);
  else {
    document.addEventListener('visibilitychange', kirim);
    if (init.activateAfter >= 0) waktu = setTimeout(kirim, init.activateAfter);
  }
  init.signal?.addEventListener('abort', bersih);
  return { get activated() { return activated; } };
};
