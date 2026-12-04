const day = x => String(x || '').slice(0,10);
const ms = x => Date.parse(`${day(x)}T00:00:00Z`);
export function businessHealth({signups=[],costs=[],payments=[],from,to}) {
 const eligible=signups.filter(m=>ms(to)-ms(m.created_at)>=7*86400000);
 const returned=eligible.filter(m=>costs.some(c=>c.member_code===m.code&&ms(c.day)>ms(m.created_at)&&ms(c.day)<=ms(m.created_at)+7*86400000));
 const seen=new Set(), buyers=new Set(), repeat=new Set();
 for(const p of [...payments].filter(p=>p.member_code&&Number(p.amount)>0&&p.paid_at).sort((a,b)=>String(a.paid_at).localeCompare(String(b.paid_at)))) {
  if(day(p.paid_at)>=from&&day(p.paid_at)<=to){buyers.add(p.member_code);if(seen.has(p.member_code))repeat.add(p.member_code);}
  seen.add(p.member_code);
 }
 return {eligible:eligible.length,returned:returned.length,buyers:buyers.size,repeat:repeat.size};
}
