// Nomor WhatsApp → angka saja dengan kode negara, tanpa plus. '' bila tidak masuk akal.
// 0812… dan 812… dianggap nomor Indonesia (62); awalan + atau 00 dipakai apa adanya sebagai kode negara.
export const normalizeWa = (v) => {
  let d = String(v || '').replace(/[^\d+]/g, '');
  const plus = d.startsWith('+');
  d = d.replace(/\D/g, '');
  if (!plus) {
    if (d.startsWith('00')) d = d.slice(2);
    else if (d.startsWith('0')) d = `62${d.slice(1)}`;
    else if (d.startsWith('8')) d = `62${d}`;
  }
  return d.length >= 9 && d.length <= 15 ? d : '';
};
