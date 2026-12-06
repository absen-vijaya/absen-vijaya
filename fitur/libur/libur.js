// FITUR JADWAL LIBUR (admin & staf) · disalin dari aplikasi lama (JS_Libur) dengan penyesuaian kecil:
// pemanggilan server ke Supabase (libur_muat, libur_simpan) dan tanpa arsip libur (menyusul di tahap arsip).
import { S as Si, call } from '../../js/inti.js';
import { $, $$, esc, svg, A, nowMs, ymdWib, ymdAdd, dow, pad, toast, dlg, sibuk, openSheet, closeSheet, titikMenu } from '../../js/ui.js';
import { HB, merah, wajibMasuk, hbKelas, hbJenis, hbJenisW, hbInfo, wmBadge, hbTahun, hbButuh, hbTerapkan } from '../../js/hb.js';

const S = { get role() { return Si.user?.peran; }, get tok() { return Si.tok; }, get user() { return { u: Si.user?.u }; }, get page() { return A.page; } };
const hariIniStr = () => ymdWib(nowMs());
let EL = null, siapa = '';
const pgSk = (w, h, r) => '<span class="gsk" style="width:' + w + ';height:' + h + 'px' + (r ? ';border-radius:' + r + 'px' : '') + '"></span>';
const SK_N = '<span class="sr">Memuat…</span>';

/* ---------- dipanggil kerangka aplikasi ---------- */
export function buka(el) {
  EL = el;
  if (siapa !== Si.user?.u) { siapa = Si.user?.u; lbReset(); LB.month = ''; LB.weekStart = ''; }   // ganti akun: data lama dibuang
  if (!el._lb) { el._lb = 1; el.addEventListener('click', klikLibur); }
  if (S.role === 'staff' && A.lihat && A.lihat.wmBaru) { A.lihat.wmBaru = false; call('tandai_lihat', { p_jenis: 'wm' }).catch(() => {}); titikMenu('libur', false); }
  openLibur();
}
export async function perbarui() { if (!(await loadLibur(true))) throw {}; }

/* ============================================================
   JADWAL LIBUR (staff dan admin)
   ============================================================ */
var BLN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
var BLNP=['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
var HARIP=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu'];
var HARI3=['Sen','Sel','Rab','Kam','Jum','Sab','Min'];
function tp(t){var p=t.split('-');return {y:+p[0],m:+p[1],d:+p[2]}}
function tglPanjang(t){var x=tp(t);return HARIP[dow(t)]+', '+x.d+' '+BLNP[x.m-1]}
function tglLengkap(t){var x=tp(t);return HARIP[dow(t)]+', '+x.d+' '+BLN[x.m-1]+' '+x.y}
function hariDlmBulan(y,m){return new Date(Date.UTC(y,m,0)).getUTCDate()}
function bulanDari(t){return t.slice(0,7)}
function bulanTambah(b,n){var p=b.split('-'),d=new Date(Date.UTC(+p[0],+p[1]-1+n,1));return d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)}
var LB={batas:'',ready:false,loading:false,err:'',map:{},kunci:{},staff:[],have:{},month:'',weekStart:'',edits:{},arsip:'',busy:false};
function lbReset(){LB.ready=false;LB.map={};LB.kunci={};LB.staff=[];LB.have={};LB.edits={};LB.err=''}
function lbAdm(){return S.role==='admin'}
function lbNames(t){return (LB.map[t]||[])}
function lbIsOff(u,t){
  var e=LB.edits[t];if(e&&e[u]!==undefined)return !!e[u];
  return lbNames(t).some(function(x){return x.u===u});
}
async function lbEnsureMonths(list){
  var need=list.filter(function(m,i){return !LB.have[m]&&list.indexOf(m)===i});
  await Promise.all(need.map(async function(m){
    var p=m.split('-'),dari=m+'-01',sampai=m+'-'+pad(hariDlmBulan(+p[0],+p[1]));
    var d=await call('libur_muat',{p:{dari:dari,sampai:sampai}});
    for(var i=1;i<=hariDlmBulan(+p[0],+p[1]);i++){var t=m+'-'+pad(i);LB.map[t]=d.libur[t]||[];LB.kunci[t]=(d.kunci&&d.kunci[t])||[]}
    LB.staff=d.staff||LB.staff;LB.arsip=d.arsipLiburSampai||'';LB.terakhir=d.terakhir||null;LB.batas=d.batasUbah||'';LB.have[m]=1;
  }));
}
function lbMonthsNeeded(){
  var t=hariIniStr(),ms=[bulanDari(t),bulanDari(ymdAdd(t,30)),bulanDari(ymdAdd(t,LB_DEPAN)),LB.month,bulanDari(LB.weekStart),bulanDari(ymdAdd(LB.weekStart,6))];
  return ms;
}
async function loadLibur(paksa){
  var ok=true,t=hariIniStr();
  if(paksa){lbReset()}
  if(!LB.month)LB.month=bulanDari(t);
  if(!LB.weekStart)LB.weekStart=t;
  LB.err='';
  if(!LB.ready){LB.loading=true;renderLibur()}
  try{
    if(lbAdm())await lbEnsureMonths(lbMonthsNeeded());
    else{
      var d=await call('libur_muat',{p:{}});
      LB.map=d.libur;LB.arsip=d.arsipLiburSampai||'';
    }
    LB.ready=true;
  }catch(e){ok=false;if(!LB.ready)LB.err=e.pesan||'Jadwal libur belum bisa dimuat.'}
  LB.loading=false;renderLibur();return ok;
}
function openLibur(){
  if(LB.ready)renderLibur();
  loadLibur(false);
}
function lbChips(list,wm){
  if(!list.length)return '<div class="lnone">'+(wm?'Tidak ada yang boleh libur':'Tidak ada yang libur')+'</div>';
  return '<div class="lnames">'+list.map(function(x){var me=!lbAdm()&&S.user&&x.u===S.user.u;return '<span class="lname'+(me?' me':'')+'">'+esc(x.n)+(me?' <span class="badge teal">Anda</span>':'')+'</span>'}).join('')+'</div>';
}
var LB_DEPAN=60; /* Jadwal Libur: daftar sampai sekitar 2 bulan ke depan (sama dengan HARI_LIBUR_DEPAN di Code.gs) */
/* Isi kartu/baris satu tanggal: keterangan tanggal merah atau WAJIB MASUK (bila ada), lalu nama yang libur */
function lbIsi(t){return hbInfo(t)+lbChips(lbNames(t),wajibMasuk(t))}
function lbHero(t,tagCls,label){
  var m=merah(t);
  return '<div class="lcardx'+(m?' '+hbKelas(m):'')+'"><div class="lh"><span class="ltag '+tagCls+'">'+label+'</span><span>'+esc(tglPanjang(t))+'</span></div>'+lbIsi(t)+'</div>';
}
function lbRows(t){
  var out=[],i,h='',bln='';
  for(i=2;i<=LB_DEPAN;i++){var d=ymdAdd(t,i);out.push({d:d,l:lbNames(d),i:i})}
  /* tanggal merah dan tanggal wajib masuk selalu tampil sebagai baris sendiri walau tidak ada yang libur */
  var penting=function(o){return o.l.length>0||!!merah(o.d)||wajibMasuk(o.d)};
  var k=0;
  while(k<out.length){
    var o=out[k],x=tp(o.d);
    if(bulanDari(o.d)!==bln){bln=bulanDari(o.d);h+='<div class="eyebrow" style="margin:'+(k?'10px':'0')+' 2px 0">'+BLN[x.m-1]+' '+x.y+'</div>'}
    if(!penting(o)){
      var j=k;while(j+1<out.length&&!penting(out[j+1])&&bulanDari(out[j+1].d)===bln)j++;
      var a=tp(out[k].d),b=tp(out[j].d);
      h+='<div class="lrow kosong">'+(j>k?(a.d+(a.m!==b.m?' '+BLNP[a.m-1]:'')+' – '+b.d+' '+BLNP[b.m-1]):(a.d+' '+BLNP[a.m-1]))+' · tidak ada yang libur</div>';
      k=j+1;continue;
    }
    var wk=dow(o.d)>=5,m=merah(o.d);
    h+='<div class="lrow'+(wk?' wk':'')+(m?' '+hbKelas(m):'')+'"><div class="d"><small>'+HARI3[dow(o.d)]+'</small><b>'+x.d+'</b></div><div class="lisi">'+lbIsi(o.d)+'</div></div>';k++;
  }
  return h;
}
function lbCal(t){
  var p=LB.month.split('-'),y=+p[0],mo=+p[1],first=LB.month+'-01',pd=dow(first),n=hariDlmBulan(y,mo),h='<div class="cal">';
  HARI3.forEach(function(x){h+='<div class="h">'+x+'</div>'});
  for(var i=0;i<pd;i++)h+='<div></div>';
  for(var d=1;d<=n;d++){
    var tg=LB.month+'-'+pad(d),l=lbNames(tg),m=merah(tg),w=wajibMasuk(tg);
    var cls=[tg===t?'today':'',tg<t?'lalu':'',m?hbKelas(m):'',w?'wm':''].filter(Boolean).join(' ');
    var lbl=tglLengkap(tg)+(m?', '+hbJenis(m)+' '+m.n:'')+(w?', wajib masuk':'')+(l.length?', ada '+l.length+' yang libur':'');
    /* semua kotak punya susunan sama (angka, lalu baris nama pendek), jadi angka tanggal selalu sejajar */
    h+='<button type="button" data-lbd="'+tg+'"'+(cls?' class="'+cls+'"':'')+' aria-label="'+esc(lbl)+'"><b class="cn">'+d+'</b><span class="hbs">'+(m?esc(m.s):'')+'</span>'+
      (w?'<span class="hbk">'+svg('lock',12)+'</span>':'')+(l.length?'<i>'+l.slice(0,3).map(function(){return '<s></s>'}).join('')+'</i>':'')+'</button>';
  }
  return h+'</div>';
}
function lbLegenda(){
  return '<div class="hblegend"><span><i class="hbsw hb-ln"></i>Libur nasional</span><span><i class="hbsw hb-cb"></i>Cuti bersama</span><span class="lk">'+svg('lock',15)+'<em>Wajib masuk</em></span><span><i class="hbdt"></i>Ada yang libur</span></div>';
}
/* Admin: daftar tanggal merah di bulan yang sedang dibuka, dengan keterangan lengkap; ketuk untuk mengatur */
function lbMerahBulan(){
  var p=LB.month.split('-'),n=hariDlmBulan(+p[0],+p[1]),rows=[];
  for(var d=1;d<=n;d++){var tg=LB.month+'-'+pad(d);if(merah(tg))rows.push(tg)}
  var isi=rows.map(function(tg){
    var m=merah(tg),w=wajibMasuk(tg),nl=lbNames(tg).length;
    return '<button type="button" class="hbrow '+hbKelas(m)+'" data-lbd="'+tg+'" aria-label="'+esc(tglLengkap(tg)+', '+m.n+', ketuk untuk mengatur')+'"><span class="d"><small>'+HARI3[dow(tg)]+'</small><b>'+tp(tg).d+'</b></span>'+
      '<span class="tx"><small class="hbjenis">'+esc(hbJenisW(m,tg))+'</small><b class="hbnama">'+esc(m.n)+'</b>'+(w?wmBadge():'<span class="st">'+(nl?'Boleh libur · '+nl+' orang libur':'Boleh libur · belum ada yang libur')+'</span>')+'</span>'+svg('chev',20)+'</button>';
  }).join('');
  return '<div class="lsec"><h2>Tanggal merah '+BLN[+p[1]-1]+'</h2><span>'+(rows.length?rows.length+' tanggal':'')+'</span></div><div class="lcardx">'+
    (isi||'<div class="lnone kecil">Tidak ada tanggal merah di bulan ini.</div>')+
    '<button class="btn" type="button" data-lbsemua="1">'+svg('list',18)+'Atur semua tanggal merah sekaligus</button></div>';
}
function lbWeek(){
  var days=[],i,t=hariIniStr();
  for(i=0;i<7;i++)days.push(ymdAdd(LB.weekStart,i));
  var h='<div class="wkscroll"><table class="grid7"><thead><tr><th></th>'+days.map(function(d){
    var m=merah(d),cls=[d===t?'td':'',m?hbKelas(m):''].filter(Boolean).join(' ');
    return '<th'+(cls?' class="'+cls+'"':'')+(m?' title="'+esc(hbJenis(m)+': '+m.n)+'"':'')+'><small>'+HARI3[dow(d)]+'</small><span class="wn">'+tp(d).d+'</span><small class="hbs">'+(m?esc(m.s.toUpperCase()):'')+'</small></th>';
  }).join('')+'</tr></thead><tbody>';
  LB.staff.forEach(function(s){
    h+='<tr><td class="n">'+esc(s.n)+'</td>'+days.map(function(d){
      if(wajibMasuk(d)){var mw=merah(d);return '<td><button type="button" class="wm '+(mw?hbKelas(mw):'hb-x')+'" disabled aria-label="'+esc(s.n)+', '+esc(tglPanjang(d))+', wajib masuk">'+svg('lock',14)+'WAJIB</button></td>'}
      var on=lbIsOff(s.u,d),base=lbNames(d).some(function(x){return x.u===s.u}),lk=!base&&(LB.kunci[d]||[]).indexOf(s.u)>=0&&!on;
      var arc=LB.batas&&d<=LB.batas;
      return '<td><button type="button" data-lbw="'+esc(s.u)+'|'+d+'" class="'+(on?'on':'')+((lk||arc)?' lk':'')+'" aria-pressed="'+on+'" aria-label="'+esc(s.n)+', '+esc(tglPanjang(d))+(lk?', sudah absen':'')+'">'+((lk||arc)?svg('lock',16):(on?'LIBUR':''))+'</button></td>';
    }).join('')+'</tr>';
  });
  return h+'</tbody></table></div>';
}
function lbEditCount(){var n=0;Object.keys(LB.edits).forEach(function(t){Object.keys(LB.edits[t]).forEach(function(u){var base=lbNames(t).some(function(x){return x.u===u});if(!!LB.edits[t][u]!==base)n++})});return n}
function renderLibur(){
  if(S.page!=='libur')return;
  var el=EL;if(!el)return;
  if(!LB.ready){
    el.innerHTML=LB.err?'<div class="empty">'+esc(LB.err)+'<br><button class="btn sm" data-lbretry="1" style="margin-top:10px">Coba lagi</button></div>':skLibur();
    return;
  }
  var t=hariIniStr(),b=ymdAdd(t,1),adm=lbAdm();
  hbButuh([t,ymdAdd(t,LB_DEPAN),LB.month?LB.month+'-01':'',LB.weekStart,LB.weekStart?ymdAdd(LB.weekStart,6):''],renderLibur);
  var h='<div class="lhero">'+lbHero(t,'now','Hari ini')+lbHero(b,'next','Besok')+'</div>';
  if(adm){
    var p=LB.month.split('-');
    h+='<div style="margin-top:16px"><button class="bigbtn" type="button" data-lbatur="1">'+svg('plus',24)+'Atur Libur</button></div>'+
     '<div class="lsec"><h2>Pilih tanggal</h2></div><div class="lcardx"><div class="calhead"><button class="sqbtn" type="button" data-lbm="-1" aria-label="Bulan sebelumnya">'+svg('chevl',24)+'</button><b>'+BLN[+p[1]-1]+' '+p[0]+'</b><button class="sqbtn" type="button" data-lbm="1" aria-label="Bulan berikutnya">'+svg('chev',24)+'</button></div>'+lbCal(t)+
     '<div style="font-size:14.5px;color:var(--fg-dim)">Titik oranye = ada yang libur. Ketuk tanggal untuk mengatur.</div>'+lbLegenda()+'</div>'+
     lbMerahBulan();
  }
  var a=ymdAdd(t,2),z=ymdAdd(t,LB_DEPAN);
  h+='<div class="lsec"><h2>Hari-hari berikutnya</h2><span>'+tp(a).d+' '+BLNP[tp(a).m-1]+' – '+tp(z).d+' '+BLNP[tp(z).m-1]+'</span></div><div class="llist">'+lbRows(t)+'</div>';
  if(adm){
    var ws=LB.weekStart,we=ymdAdd(ws,6),ec=lbEditCount();
    h+='<div class="hide-m"><div class="lsec"><h2>Atur satu minggu sekaligus</h2><span>'+tp(ws).d+' '+BLNP[tp(ws).m-1]+' – '+tp(we).d+' '+BLNP[tp(we).m-1]+'</span></div><div class="lcardx">'+
     '<div class="calhead"><button class="sqbtn" type="button" data-lbwk="-7" aria-label="Minggu sebelumnya">'+svg('chevl',24)+'</button><span style="font-size:15px;color:var(--fg-dim)">Ketuk kotak untuk menandai LIBUR</span><button class="sqbtn" type="button" data-lbwk="7" aria-label="Minggu berikutnya">'+svg('chev',24)+'</button></div>'+
     lbWeek()+'<div style="font-size:14px;color:var(--fg-dim)">Gembok = staff sudah absen hari itu, tanggalnya sudah diarsipkan, atau tanggal itu WAJIB MASUK.</div>'+
     '<button class="bigbtn" type="button" data-lbsave="1" style="max-width:360px"'+(ec?'':' disabled')+'>'+svg('check',22)+'Simpan perubahan'+(ec?' ('+ec+')':'')+'</button></div></div>';
  }
  el.innerHTML=h;
}
async function klikLibur(e){
  var t=e.target.closest('[data-lbretry],[data-lbd],[data-lbatur],[data-lbm],[data-lbw],[data-lbwk],[data-lbsave],[data-lbarc],[data-lbsemua]');if(!t)return;
  if(t.hasAttribute('data-lbretry')){loadLibur(true);return}
  if(!lbAdm())return;
  if(t.hasAttribute('data-lbd')){liburSheet(t.getAttribute('data-lbd'));return}
  if(t.hasAttribute('data-lbatur')){liburSheet(ymdAdd(hariIniStr(),1));return}
  if(t.hasAttribute('data-lbsemua')){lbSemuaSheet();return}
  if(t.hasAttribute('data-lbm')){LB.month=bulanTambah(LB.month,+t.getAttribute('data-lbm'));await lbGeser();return}
  if(t.hasAttribute('data-lbwk')){
    LB.weekStart=ymdAdd(LB.weekStart,+t.getAttribute('data-lbwk'));await lbGeser();return;
  }
  if(t.hasAttribute('data-lbw')){
    var p=t.getAttribute('data-lbw').split('|'),u=p[0],d=p[1];
    if(t.classList.contains('lk')||wajibMasuk(d))return;
    var now=lbIsOff(u,d);if(!LB.edits[d])LB.edits[d]={};LB.edits[d][u]=!now;renderLibur();return;
  }
  if(t.hasAttribute('data-lbsave')){lbSimpanMinggu(t);return}
}
async function lbGeser(){
  try{await lbEnsureMonths(lbMonthsNeeded())}catch(e){if(S.tok)toast('Belum bisa dimuat\n'+(e.pesan||'Periksa sinyal.'),'err')}
  renderLibur();
}
async function lbSimpanMinggu(btn){
  var items=[],dates={};
  Object.keys(LB.edits).forEach(function(d){
    if(wajibMasuk(d))return;
    var changed=Object.keys(LB.edits[d]).some(function(u){return !!LB.edits[d][u]!==lbNames(d).some(function(x){return x.u===u})});
    if(changed)dates[d]=1;
  });
  Object.keys(dates).sort().forEach(function(d){
    items.push({tgl:d,u:LB.staff.filter(function(s){return lbIsOff(s.u,d)}).map(function(s){return s.u})});
  });
  if(!items.length)return;
  var _r=sibuk(btn,'Menyimpan…');
  try{
    await call('libur_simpan',{p_items:items});
    items.forEach(function(it){delete LB.have[bulanDari(it.tgl)]});
    LB.edits={};await lbGeser();
    toast('Libur tersimpan\n'+items.length+' tanggal diperbarui.');
  }catch(er){
    if(!S.tok)return;
    _r();
    dlg({kind:'err',title:'Libur belum tersimpan',text:er.pesan||'Coba lagi.',btns:[{t:'Tutup',primary:true}]});
  }
}
/* Lembar satu tanggal: pilih "Wajib masuk semua" atau "Boleh libur" (lalu pilih nama yang libur) */
function liburSheet(tgl){
  var cur=tgl,draft={},mode=null;
  function namaList(){
    var arc=LB.batas&&cur<=LB.batas;
    return LB.staff.map(function(s){
      var base=lbNames(cur).some(function(x){return x.u===s.u}),on=draft[s.u]!==undefined?draft[s.u]:base;
      var lk=!base&&(LB.kunci[cur]||[]).indexOf(s.u)>=0;
      return '<button type="button" class="tgl'+(on?' on':'')+((lk||arc)?' lock':'')+'" data-tu="'+esc(s.u)+'" aria-pressed="'+on+'"><span class="ini">'+esc(s.n.slice(0,2))+'</span><b>'+esc(s.n)+(lk?'<br><small>sudah absen hari itu</small>':'')+'</b><span class="box">'+(on?svg('check',20):(lk?svg('lock',16):''))+'</span></button>';
    }).join('');
  }
  function opsi(k,ico,judul,ket,mati){
    var on=mode===k;
    return '<button type="button" class="opsi'+(on?' on':'')+'" data-opsi="'+k+'" aria-pressed="'+on+'"'+(mati?' disabled':'')+'><span class="oi'+(k==='wm'?' wm':'')+'">'+svg(ico,20)+'</span><span class="ot"><b>'+judul+'</b><small>'+ket+'</small></span><span class="or" aria-hidden="true"></span></button>';
  }
  function paint(){
    if(mode===null)mode=wajibMasuk(cur)?'wm':'boleh';
    var arc=LB.batas&&cur<=LB.batas,m=merah(cur),lewat=cur<hariIniStr(),ada=lbNames(cur);
    var wmMati=lewat&&!wajibMasuk(cur);
    openSheet('<h3>'+svg('cal',22)+'Libur · '+esc(tglPanjang(cur))+'</h3>'+
     '<div class="fld"><label for="lbDate">Tanggal</label><input id="lbDate" type="date" value="'+cur+'"></div>'+
     (m?'<div class="hbinfo hbbox '+hbKelas(m)+'"><div class="hbtx"><small class="hbjenis">'+esc(hbJenisW(m,cur))+'</small><b class="hbnama">'+esc(m.n)+'</b></div></div>':'')+
     (arc?'<div class="sheetnote warn">'+svg('warn',18)+'<span>Tanggal ini sudah diarsipkan, jadwal liburnya tidak bisa diubah.</span></div>':'')+
     '<div class="eyebrow">Di tanggal ini</div>'+
     opsi('wm','lock','Wajib masuk semua','Tidak ada staff yang boleh libur. Staff melihat tanda WAJIB MASUK.',wmMati||arc)+
     opsi('boleh','users','Boleh libur','Pilih staff yang libur, seperti biasa.',arc)+
     (wmMati?'<p class="cap" style="margin:0">Tanggal yang sudah lewat tidak bisa ditandai wajib masuk.</p>':'')+
     (mode==='wm'&&ada.length?'<div class="sheetnote warn">'+svg('warn',18)+'<span>Sudah ada yang dijadwalkan libur: <b>'+esc(ada.map(function(x){return x.n.toUpperCase()}).join(', '))+'</b>. Saat disimpan, liburnya dihapus.</span></div>':'')+
     (mode==='boleh'?'<p>Ketuk nama untuk menandai libur. Staff yang libur tidak bisa absen hari itu.</p><div class="tglist" id="lbList">'+namaList()+'</div>':'')+
     '<p id="lbMsg" class="lmsg err" style="text-align:left;min-height:18px"></p>'+
     '<div class="btnrow"><button class="btn flex1" id="lbNo" style="min-height:54px;font-size:17px">Batal</button><button class="btn primary flex1" id="lbOk" style="min-height:54px;font-size:17px"'+(arc?' disabled':'')+'>Simpan</button></div>');
    $('#lbNo').addEventListener('click',closeSheet);
    $$('#sheet [data-opsi]').forEach(function(b){b.addEventListener('click',function(){if(this.disabled)return;mode=this.getAttribute('data-opsi');paint()})});
    var lst=$('#lbList');
    if(lst)lst.addEventListener('click',function(e){
      var b=e.target.closest('[data-tu]');if(!b||b.classList.contains('lock'))return;
      var u=b.getAttribute('data-tu'),base=lbNames(cur).some(function(x){return x.u===u}),now=draft[u]!==undefined?draft[u]:base;
      draft[u]=!now;var on=!now;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.querySelector('.box').innerHTML=on?svg('check',20):'';
    });
    $('#lbDate').addEventListener('change',async function(){
      var v=this.value;if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;
      try{await Promise.all([lbEnsureMonths([bulanDari(v)]),hbTahun(+v.slice(0,4))])}catch(er){$('#lbMsg').textContent=er.pesan||'Belum bisa dimuat.';return}
      cur=v;draft={};mode=null;paint();
    });
    $('#lbOk').addEventListener('click',async function(){
      var b=this;if(b.disabled)return;var _rb=sibuk(b,'Menyimpan…');$('#lbMsg').textContent='';
      var items,us=[],wm=mode==='wm';
      if(wm)items=[{tgl:cur,wm:true,hapus:true}];
      else{
        us=LB.staff.filter(function(s){var base=lbNames(cur).some(function(x){return x.u===s.u});return draft[s.u]!==undefined?draft[s.u]:base}).map(function(s){return s.u});
        items=[{tgl:cur,u:us}];if(wajibMasuk(cur))items[0].wm=false;
      }
      try{
        var r=await call('libur_simpan',{p_items:items});
        hbTerapkan(r);delete LB.have[bulanDari(cur)];closeSheet();
        if(S.page==='libur'){await lbGeser()}
        if(wm)toast('Tersimpan\n'+tglPanjang(cur)+' ditandai WAJIB MASUK'+(r&&r.dihapus?' · '+r.dihapus+' libur dihapus':'')+'.');
        else toast('Libur tersimpan\n'+tglPanjang(cur)+' · '+(us.length?us.length+' orang libur':'tidak ada yang libur'));
      }catch(er){
        if(!S.tok)return;_rb();$('#lbMsg').textContent=er.pesan||'Belum tersimpan. Coba lagi.';
      }
    });
  }
  Promise.all([lbEnsureMonths([bulanDari(cur)]),hbTahun(+cur.slice(0,4))]).then(paint,function(er){toast('Belum bisa dimuat\n'+(er&&er.pesan||'Periksa sinyal.'),'err')});
}
/* Lembar "Atur semua tanggal merah": semua tanggal merah 12 bulan ke depan, nyalakan yang wajib masuk */
async function lbSemuaSheet(){
  var t=hariIniStr(),akhir=ymdAdd(t,365),y=+t.slice(0,4);
  openSheet('<h3>'+svg('lock',22)+'Atur semua tanggal merah</h3><div class="empty"><span class="spin"></span> Memuat tanggal merah…</div>');
  await Promise.all([hbTahun(y),hbTahun(y+1)]);
  if($('#sheetwrap').hidden)return;
  var list=Object.keys(HB.m).filter(function(d){return d>=t&&d<akhir}).sort(),draft={},jalan=false;
  list.forEach(function(d){draft[d]=wajibMasuk(d)});
  var bl='',rows='';
  list.forEach(function(d){
    var m=merah(d),x=tp(d),nl=wajibMasuk(d)?0:lbNames(d).length;
    if(bulanDari(d)!==bl){bl=bulanDari(d);rows+='<div class="eyebrow hbmon">'+BLN[x.m-1]+' '+x.y+'</div>'}
    rows+='<div class="hbrow '+hbKelas(m)+'"><span class="tx"><small class="hbjenis">'+esc(hbJenisW(m,d))+'</small><b class="hbnama">'+esc(m.n)+'</b><span class="st">'+esc(tglPanjang(d)+' '+x.y)+(nl?' · '+nl+' orang libur':'')+'</span></span>'+
      '<button type="button" class="sw" role="switch" aria-checked="'+(!!draft[d])+'" aria-label="'+esc('Wajib masuk '+tglLengkap(d))+'" data-hbsw="'+d+'"></button></div>';
  });
  openSheet('<h3>'+svg('lock',22)+'Atur semua tanggal merah</h3><p>Nyalakan tanggal yang wajib masuk. Daftar 12 bulan ke depan, terisi otomatis dari kalender libur nasional.</p>'+
    (list.length?'<div class="btnrow"><button class="btn sm" type="button" id="hbAll">Wajib masuk semua</button><button class="btn sm" type="button" id="hbNone">Matikan semua</button></div><div class="hblist">'+rows+'</div>'
      :'<div class="empty">Belum ada data tanggal merah untuk 12 bulan ke depan.</div>')+
    '<p id="hbMsg" class="lmsg err" style="text-align:left;min-height:18px"></p>'+
    '<div class="btnrow"><button class="btn flex1" id="hbNo" type="button">Batal</button><button class="btn primary flex1" id="hbOk" type="button" disabled>Simpan</button></div>');
  function ubahan(){return list.filter(function(d){return !!draft[d]!==wajibMasuk(d)})}
  function segar(){
    $$('#sheet [data-hbsw]').forEach(function(b){b.setAttribute('aria-checked',!!draft[b.getAttribute('data-hbsw')])});
    var n=list.filter(function(d){return draft[d]}).length,ok=$('#hbOk');
    if(ok&&!jalan){ok.disabled=!ubahan().length;ok.textContent='Simpan ('+n+' wajib masuk)'}
  }
  segar();
  $('#hbNo').addEventListener('click',function(){if(!jalan)closeSheet()});
  if($('#hbAll'))$('#hbAll').addEventListener('click',function(){list.forEach(function(d){draft[d]=true});segar()});
  if($('#hbNone'))$('#hbNone').addEventListener('click',function(){list.forEach(function(d){draft[d]=false});segar()});
  $$('#sheet [data-hbsw]').forEach(function(b){b.addEventListener('click',function(){var d=this.getAttribute('data-hbsw');draft[d]=!draft[d];segar()})});
  async function kirim(hapus){
    var items=ubahan().map(function(d){return draft[d]?{tgl:d,wm:true,hapus:!!hapus}:{tgl:d,wm:false}});
    if(!items.length){closeSheet();return}
    var ok=$('#hbOk');jalan=true;if(ok){ok.disabled=true;ok.textContent='Menyimpan…'}$('#hbMsg').textContent='';
    try{
      var r=await call('libur_simpan',{p_items:items});
      hbTerapkan(r);items.forEach(function(it){delete LB.have[bulanDari(it.tgl)]});
      closeSheet();if(S.page==='libur')await lbGeser();
      var n=list.filter(function(d){return wajibMasuk(d)}).length;
      toast('Tersimpan\n'+n+' tanggal merah WAJIB MASUK'+(r&&r.dihapus?' · '+r.dihapus+' libur dihapus':'')+'.');
    }catch(er){
      if(!S.tok)return;jalan=false;segar();
      if(er.kode==='KONFLIK'){
        dlg({kind:'ask',title:'Hapus libur yang sudah dijadwalkan?',text:er.pesan,btns:[{t:'Batal'},{t:'Ya, hapus dan simpan',primary:true,fn:function(){return kirim(true)}}]});
        return;
      }
      var m=$('#hbMsg');if(m)m.textContent=er.pesan||'Belum tersimpan. Coba lagi.';
    }
  }
  $('#hbOk').addEventListener('click',function(){if(!jalan)kirim(false)});
}

function skLibur(){
  var hero='<div class="lcardx" aria-hidden="true"><div class="lh">'+pgSk('80px',22,999)+pgSk('110px',15)+'</div><div class="lnames">'+pgSk('110px',46,14)+pgSk('90px',46,14)+'</div></div>';
  var h=SK_N+'<div class="lhero">'+hero+hero+'</div>';
  if(lbAdm()){
    var cal='';for(var i=0;i<35;i++)cal+=pgSk('100%',58,12);
    h+='<div style="margin-top:16px" aria-hidden="true">'+pgSk('100%',56,16)+'</div><div class="lsec" aria-hidden="true">'+pgSk('140px',19)+'</div>'+
       '<div class="lcardx" aria-hidden="true"><div class="calhead">'+pgSk('48px',48,14)+pgSk('140px',19)+pgSk('48px',48,14)+'</div><div class="cal">'+cal+'</div></div>';
  }
  var rows='';for(var j=0;j<5;j++)rows+='<div class="lrow" aria-hidden="true"><div class="d" style="gap:4px">'+pgSk('30px',13)+pgSk('34px',28)+'</div><div class="lnames">'+pgSk('110px',46,14)+'</div></div>';
  return h+'<div class="lsec" aria-hidden="true">'+pgSk('200px',19)+pgSk('110px',15)+'</div><div class="llist">'+rows+'</div>';
}

