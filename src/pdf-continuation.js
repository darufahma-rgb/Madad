// Keep the latest ranged PDF locally for each account so the next range can reuse it.
async function pdfCache(mode, run) {
  const db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('talqeeh-pdf-continuation', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('latest');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction('latest', mode);
      const request = run(tx.objectStore('latest'));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
      tx.onerror = () => reject(tx.error);
    });
  } finally { db.close(); }
}

export async function getPdfContinuation(owner, setId) {
  if (!owner) return null;
  try {
    const entry = await pdfCache('readonly', store => store.get(owner));
    return entry?.setId === setId ? entry : null;
  } catch { return null; }
}

export async function savePdfContinuation(owner, setId, entry) {
  if (!owner || !entry) return;
  try { await pdfCache('readwrite', store => store.put({ ...entry, setId }, owner)); }
  catch { /* A local storage failure leaves file selection available. */ }
}

export async function forgetPdfContinuation(owner, setId) {
  if (!owner) return;
  try {
    await pdfCache('readwrite', store => {
      const request = store.get(owner);
      request.onsuccess = () => { if (request.result?.setId === setId) store.delete(owner); };
      return request;
    });
  } catch { /* The material deletion is independent of the local cache. */ }
}

export function nextPdfRange(title) {
  const match = String(title || '').match(/\(hlm\. (\d+)-(\d+)\)$/);
  if (!match) return {};
  const [, first, last] = match.map(Number);
  return first > 0 && last >= first ? { from: last + 1, size: last - first + 1 } : {};
}
