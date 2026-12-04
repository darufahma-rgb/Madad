// Do not silently treat a truncated scan as a complete business metric.
export async function fetchAnalyticsRows(path, readPage) {
 const rows = [];
 for (let offset=0; offset<200000; offset+=1000) {
  const page = await readPage(`${path}${path.includes('?')?'&':'?'}limit=1000&offset=${offset}`);
  if (!Array.isArray(page)) return {rows,missing:true,incomplete:offset>0};
  rows.push(...page);
  if(page.length<1000) return {rows,missing:false,incomplete:false};
 }
 throw new Error('Data analitik melebihi batas aman; ringkasan tidak ditampilkan agar tidak menyesatkan.');
}
