const KEY='dompetku-v1';
const blank=()=>({wallets:[{id:'cash',name:'Tunai',start:0},{id:'bank',name:'Bank',start:0}],tx:[],loans:[]});
let db=blank();
try{db=JSON.parse(localStorage.getItem(KEY))||db}catch(e){}
const CAT={out:['Makan','Transportasi','Belanja','Tagihan','Kesehatan','Hiburan','Lainnya'],in:['Gaji','Komisi','Bonus','Usaha','Lainnya']};
const TABS={tx:'Transaksi',wallet:'Dompet',report:'Laporan',loan:'Pinjaman',set:'Pengaturan'};
const $=s=>document.querySelector(s);
const rp=n=>(n<0?'-':'')+'Rp'+Math.abs(n).toLocaleString('id-ID');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
let tab='tx',month=today().slice(0,7);
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){alert('Gagal menyimpan. Penyimpanan penuh atau diblokir.')}render()}
const wname=id=>db.wallets.find(w=>w.id===id)?.name||'?';
const balance=w=>db.tx.reduce((s,t)=>{
 if(t.wallet===w.id)s+=t.type==='in'?t.amount:-t.amount;
 if(t.type==='move'&&t.to===w.id)s+=t.amount;return s},w.start);
const total=(list,type)=>list.filter(t=>t.type===type).reduce((s,t)=>s+t.amount,0);
const inMonth=()=>db.tx.filter(t=>t.date.startsWith(month));
const dayName=d=>new Date(d+'T00:00').toLocaleDateString('id-ID',{weekday:'long',day:'numeric',month:'long'});
function head(){
 const l=inMonth(),i=total(l,'in'),o=total(l,'out');
 return `<div class="month"><button data-m="-1" aria-label="Bulan sebelumnya">‹</button><b>${new Date(month+'-01T00:00').toLocaleDateString('id-ID',{month:'long',year:'numeric'})}</b><button data-m="1" aria-label="Bulan berikutnya">›</button></div>
 <div class="card sum"><div><small>Masuk</small><b class="in">${rp(i)}</b></div><div><small>Keluar</small><b class="out">${rp(o)}</b></div><div><small>Selisih</small><b>${rp(i-o)}</b></div></div>`;
}
const views={
 tx(){
  const l=inMonth().sort((a,b)=>b.date.localeCompare(a.date));
  const days=[...new Set(l.map(t=>t.date))];
  return head()+(days.map(d=>{const x=l.filter(t=>t.date===d);return `<h2><span>${dayName(d)}</span><span>Keluar ${rp(total(x,'out'))}</span></h2><div class="card">${x.map(t=>`<div class="row" data-edit="${t.id}"><div>${esc(t.type==='move'?'Transfer':t.category)}<small>${esc(t.type==='move'?wname(t.wallet)+' → '+wname(t.to):wname(t.wallet))}${t.note?' · '+esc(t.note):''}</small></div><b class="${t.type==='move'?'':t.type}">${t.type==='out'?'-':t.type==='in'?'+':''}${rp(t.amount)}</b></div>`).join('')}</div>`}).join('')||'<p><small>Belum ada transaksi. Tekan + untuk menambah.</small></p>');
 },
 wallet(){
  return `<div class="card"><div class="row"><b>Total saldo</b><b>${rp(db.wallets.reduce((s,w)=>s+balance(w),0))}</b></div></div><div class="card">${db.wallets.map(w=>`<div class="row" data-edit="${w.id}"><span>${esc(w.name)}</span><b>${rp(balance(w))}</b></div>`).join('')}</div>`;
 },
 report(){
  const l=inMonth();
  return head()+['out','in'].map(type=>{
   const sum=total(l,type),by={};l.filter(t=>t.type===type).forEach(t=>by[t.category]=(by[t.category]||0)+t.amount);
   return `<h2><span>${type==='out'?'Pengeluaran':'Pemasukan'} per kategori</span></h2><div class="card">${Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([c,v])=>`<div class="row"><div style="flex:1">${esc(c)} <small>${Math.round(v/sum*100)}%</small><div class="bar" style="width:${v/sum*100}%"></div></div><b>${rp(v)}</b></div>`).join('')||'<div class="row"><small>Belum ada data</small></div>'}</div>`}).join('');
 },
 loan(){
  return ['debt','credit'].map(k=>{const l=db.loans.filter(x=>x.kind===k);return `<h2><span>${k==='debt'?'Hutang saya':'Piutang (dipinjam orang)'}</span><span>Belum lunas ${rp(l.filter(x=>!x.paid).reduce((s,x)=>s+x.amount,0))}</span></h2><div class="card">${l.map(x=>`<div class="row" data-edit="${x.id}"><div>${esc(x.name)}<small>${x.due?'Jatuh tempo '+x.due:'Tanpa jatuh tempo'}${x.paid?' · Lunas':''}</small></div><b>${rp(x.amount)}</b></div>`).join('')||'<div class="row"><small>Kosong</small></div>'}</div>`}).join('');
 },
 set(){
  return `<button class="full" id="backup">Backup data (JSON)</button><label class="btn full">Pulihkan dari backup<input type="file" id="restore" accept=".json" hidden></label><button class="full" id="csv">Ekspor transaksi (CSV)</button><button class="full out" id="reset">Hapus semua data</button><p><small>Data hanya tersimpan di perangkat ini. Lakukan backup secara rutin.</small></p>`;
 }
};
function render(){
 $('#title').textContent=TABS[tab];
 $('#view').innerHTML=views[tab]();
 $('#fab').hidden=tab==='report'||tab==='set';
 $('#nav').innerHTML=Object.entries(TABS).map(([k,v])=>`<button data-tab="${k}" class="${k===tab?'on':''}">${v}</button>`).join('');
}
const field=(label,name,val='',type='text',extra='')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;
const select=(label,name,opts,val)=>`<label>${label}<select name="${name}">${opts.map(([v,t])=>`<option value="${esc(v)}" ${v===val?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
const money=(label,name,val,min=1)=>field(label,name,val,'number',`min="${min}" step="1" inputmode="numeric" required`);
function open(id){
 const listName={tx:'tx',wallet:'wallets',loan:'loans'}[tab];
 const old=db[listName].find(x=>x.id===id);
 const d=old||{type:'out',date:today(),wallet:db.wallets[0].id,kind:'debt'};
 const wallets=db.wallets.map(w=>[w.id,w.name]);
 const draw=v=>{
  let h;
  if(tab==='tx')h=select('Jenis','type',[['out','Pengeluaran'],['in','Pemasukan'],['move','Transfer']],v.type)+money('Jumlah (Rp)','amount',v.amount)+
   (v.type==='move'?select('Dari','wallet',wallets,v.wallet)+select('Ke','to',wallets,v.to||wallets.find(w=>w[0]!==v.wallet)?.[0]):select('Kategori','category',CAT[v.type].map(c=>[c,c]),v.category)+select('Dompet','wallet',wallets,v.wallet))+
   field('Tanggal','date',v.date,'date','required')+field('Catatan','note',v.note);
  else if(tab==='wallet')h=field('Nama dompet','name',v.name,'text','required')+money('Saldo awal (Rp)','start',v.start??0,0);
  else h=select('Jenis','kind',[['debt','Hutang saya'],['credit','Piutang']],v.kind)+field('Nama orang','name',v.name,'text','required')+money('Jumlah (Rp)','amount',v.amount)+field('Jatuh tempo','due',v.due,'date')+select('Status','paid',[['','Belum lunas'],['1','Lunas']],v.paid?'1':'');
  $('#form').innerHTML=h+`<div class="actions">${old?'<button type="button" class="del">Hapus</button>':''}<button type="button" class="cancel">Batal</button><button class="primary">Simpan</button></div>`;
 };
 const read=()=>Object.fromEntries(new FormData($('#form')));
 draw(d);
 $('#form').onchange=e=>{if(e.target.name==='type')draw({...d,...read()})};
 $('#form').onclick=e=>{
  if(e.target.matches('.cancel'))$('#dlg').close();
  if(e.target.matches('.del')){
   if(tab==='wallet'&&(db.wallets.length<2||db.tx.some(t=>t.wallet===id||t.to===id)))return alert('Dompet yang punya transaksi, atau dompet terakhir, tidak bisa dihapus.');
   if(confirm('Hapus data ini?')){db[listName]=db[listName].filter(x=>x.id!==id);$('#dlg').close();save()}
  }
 };
 $('#form').onsubmit=e=>{
  e.preventDefault();
  const v=read();
  if('amount' in v)v.amount=Number(v.amount);
  if('start' in v)v.start=Number(v.start);
  if('paid' in v)v.paid=!!v.paid;
  if(v.type==='move'&&v.wallet===v.to)return alert('Pilih dua dompet yang berbeda.');
  const item={...v,id:old?.id||uid()};
  if(old)db[listName][db[listName].indexOf(old)]=item;else db[listName].push(item);
  if(tab==='tx')month=item.date.slice(0,7);
  $('#dlg').close();save();
 };
 $('#dlg').showModal();
}
function download(name,text,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
document.addEventListener('click',e=>{
 const t=e.target.closest('[data-tab],[data-m],[data-edit],#fab,#backup,#csv,#reset');
 if(!t)return;
 if(t.dataset.tab){tab=t.dataset.tab;render()}
 else if(t.dataset.m){const [y,m]=month.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+Number(t.dataset.m),1));month=d.toISOString().slice(0,7);render()}
 else if(t.dataset.edit)open(t.dataset.edit);
 else if(t.id==='fab')open();
 else if(t.id==='backup')download(`dompetku-${today()}.json`,JSON.stringify(db),'application/json');
 else if(t.id==='csv'){
  const q=s=>{s=String(s??'');if(/^[=+\-@]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};
  download(`transaksi-${today()}.csv`,'\ufeff'+[['Tanggal','Jenis','Kategori','Dompet','Ke','Jumlah','Catatan'],...db.tx.map(x=>[x.date,{in:'Masuk',out:'Keluar',move:'Transfer'}[x.type],x.category,wname(x.wallet),x.to?wname(x.to):'',x.amount,x.note])].map(r=>r.map(q).join(';')).join('\r\n'),'text/csv');
 }
 else if(t.id==='reset'&&confirm('Hapus SEMUA data? Tidak bisa dibatalkan.')){db=blank();save()}
});
document.addEventListener('change',async e=>{
 if(e.target.id!=='restore'||!e.target.files[0])return;
 try{
  const d=JSON.parse(await e.target.files[0].text());
  if(!d.wallets?.length||!Array.isArray(d.tx)||!Array.isArray(d.loans))throw 0;
  if(confirm('Ganti data sekarang dengan isi backup?')){db=d;save()}
 }catch(x){alert('File backup tidak valid.')}
});
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
