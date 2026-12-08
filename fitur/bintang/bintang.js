// FITUR BINTANG KEHADIRAN · staf (menu Bintang) dan admin (Rekap > BINTANG). Disalin dari aplikasi lama (JS_Bintang)
// dengan penyesuaian: server bintang_bulan (Supabase), tanda sudah dilihat lewat tandai_lihat. Gambar di repo aset GitHub.
// Tab BINTANG di Rekap memakai tampilDi() dari file ini (satu sumber tampilan Bintang).
import { S as Si, call } from '../../js/inti.js';
import { $, esc, svg, A, pad, toast, titikMenu, ymdWib, nowMs, bayangan } from '../../js/ui.js';

const BT = { data: null, bulan: '', err: '', t: 0, cache: {}, seq: 0 };
const BLN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const BLNP = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
const tp = t => { const p = t.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; };
const kata = (s, max) => { s = String(s == null ? '' : s); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
const bulanTambah = (b, n) => { const p = b.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1 + n, 1)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1); };
const btIsStaff = () => !!(BT.data && BT.data.staff);
const pgSk = (w, h, r) => '<span class="gsk" style="width:' + w + ';height:' + h + 'px' + (r ? ';border-radius:' + r + 'px' : '') + '"></span>';
const skBaris = a => '<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px">' + pgSk(a[0], 16) + pgSk(a[1], 13) + '</div>';
const skOrang = () => '<div class="person" aria-hidden="true"><div class="top"><div class="who" style="flex:1">' + pgSk('42px', 42, 10) + skBaris(['55%', '75%']) + '</div>' + pgSk('80px', 24, 6) + '</div><div class="meta">' + pgSk('55%', 14) + pgSk('30%', 14) + '</div></div>';
const skNav = () => '<div class="wk-nav" aria-hidden="true">' + pgSk('52px', 52, 14) + '<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px">' + pgSk('70%', 17) + pgSk('40%', 13) + '</div>' + pgSk('52px', 52, 14) + '</div>';
const skLama = () => '<span class="sr">Memuat…</span><div class="wk-top">' + skNav() + '</div><div class="bt-hero" aria-hidden="true">' + pgSk('54px', 54, 14) + skBaris(['50%', '80%']) + '</div><div style="margin-top:12px" aria-hidden="true">' + pgSk('100%', 220, 14) + '</div><div class="row" style="margin-top:14px" aria-hidden="true">' + pgSk('190px', 18) + pgSk('90px', 24, 6) + '</div><div class="grid2" style="margin-top:8px">' + skOrang() + skOrang() + '</div>';

/* tempat tampil: el + kepala (judul halaman staf atau tab Rekap admin) */
let EL = null, KEPALA = () => '', siapa = '';
// Bayangan = tampilan asli dengan data contoh (bentuk & ukuran sama), jadi saat data datang tidak bergeser (1.6.2)
function skBintang() {
  const t = ymdWib(nowMs()), b = t.slice(0, 7), lalu = BT.cache[BT.bulan || b];
  const F = lalu || { bulan: b, bulanIni: b, sampai: t, staff: Si.user?.peran === 'staff', ruang: {}, toko: ['A', 'B', 'C', 'D', 'E'],
    baris: [{ n: 'Memuat nama', u: '-1', tk: 1, avg: '08:00', toko: '', juara: true, masuk: 1, bintang: true, beruntun: 0 }, { n: 'Memuat nama', u: '-2', tk: 2, avg: '08:00', toko: '', juara: false, masuk: 1, bintang: true, beruntun: 0 }] };
  try { return btNav(F) + btBody(F); } catch (e) { return skLama(); }
}
function gambar() {
  if (!EL || !EL.isConnected) return;
  if (!BT.data) { const kp = KEPALA(); EL.innerHTML = kp + (BT.err ? '<div class="empty">' + esc(BT.err) + '<br><button class="btn sm" data-btretry="1" style="margin-top:10px">Coba lagi</button></div>' : skBintang()); if (!BT.err) bayangan(EL, '.tabs2,h1,.gh1,style'); return; }
  EL.innerHTML = KEPALA() + btNav(BT.data) + btBody(BT.data);
}
async function muat(bulan) {
  const q = ++BT.seq;
  if (bulan && !BT.data && BT.cache[bulan]) BT.data = BT.cache[bulan];   // bulan yang pernah dibuka: tampil dulu, lalu diperbarui
  BT.err = '';
  try { const d = await call('bintang_bulan', { p_bulan: bulan || '' }); if (q !== BT.seq) return true; BT.data = d; BT.bulan = d.bulan; BT.t = Date.now(); BT.cache[d.bulan] = d; }
  catch (e) { if (q !== BT.seq) return false; BT.err = e.pesan || 'Data bintang belum bisa dimuat.'; gambar(); return false; }
  gambar(); return true;
}
function siap(el, kepala) {
  if (siapa !== Si.user?.u) { siapa = Si.user?.u; Object.assign(BT, { data: null, bulan: '', cache: {}, t: 0 }); }   // ganti akun: data lama dibuang
  EL = el; KEPALA = kepala;
  if (!el._bt) { el._bt = 1; el.addEventListener('click', klik); }
  gambar();
  if (!BT.data || Date.now() - BT.t > 120000) return muat(BT.bulan);
  return Promise.resolve(true);
}

/* ---------- dipanggil kerangka aplikasi (menu Bintang staf) ---------- */
export function buka(el) {
  if (A.lihat && !A.lihat.bt) { A.lihat.bt = true; call('tandai_lihat', { p_jenis: 'bt' }).catch(() => {}); }
  titikMenu('bintang', false);
  return siap(el, () => '<h1 class="bt-title">Bintang Kehadiran</h1>');
}
export async function perbarui() { if (!(await muat(BT.bulan))) throw {}; }
/* ---------- dipakai tab BINTANG di Rekap (admin) ---------- */
export const tampilDi = (el, kepala) => siap(el, kepala);
export const muatUlang = () => muat(BT.bulan);

function klik(e) {
  if (!EL || !EL.contains(e.target)) return;
  if (e.target.closest('[data-btretry]')) { muat(BT.bulan); return; }
  const bn = e.target.closest('[data-btn]');
  if (bn) { if (bn.disabled) return; const bm = bulanTambah(BT.data ? BT.data.bulan : BT.bulan, +bn.dataset.btn); BT.data = null; gambar(); muat(bm); return; }
  const bu = e.target.closest('[data-bu]');
  if (bu && BT.data) {
    const bk = BT.data.baris.find(r => r.u === bu.dataset.bu); if (!bk) return;
    toast(btIsStaff() ? bk.n + (bk.juara ? ': juara bulan ini' : bk.bintang ? ': bintang bulan ini' : ': belum bintang bulan ini')
      : bk.n + ': masuk ' + bk.masuk + ' hari, terlambat ' + bk.telat + 'x' + (bk.tidak ? ', tidak masuk ' + bk.tidak + ' hari' : ''));
  }
}

/* ===== tampilan (sama dengan aplikasi lama) ===== */
var BT_CROWN='<svg class="bt-ic" viewBox="-10 -13 20 14" width="18" height="13" aria-hidden="true"><path d="M-8 0 L-8 -9 L-4 -4 L0 -11 L4 -4 L8 -9 L8 0 Z" fill="currentColor"/></svg>';
function btStarPts(cx,cy,ro,ri){
  var p=[];
  for(var i=0;i<10;i++){var a=-Math.PI/2+i*Math.PI/5,r=i%2?ri:ro;p.push((cx+r*Math.cos(a)).toFixed(1)+','+(cy+r*Math.sin(a)).toFixed(1))}
  return p.join(' ');
}
var BT_STAR='<svg class="bt-ic" viewBox="-7 -7 14 14" width="14" height="14" aria-hidden="true"><polygon points="'+btStarPts(0,0,6.5,2.8)+'" fill="currentColor"/></svg>';
function btTone(m){
  if(m.juara)return 'gold';
  if(m.bintang)return 'ok';
  if(btIsStaff())return 'mute';
  return m.tidak?'err':m.telat?'late':'mute';
}
/* ===== Denah Bintang bergambar: ruangan per toko + tokoh per staff (gambar di GitHub aset/bintang) ===== */
var BTA='https://absen-vijaya.github.io/aset/';
(function(){if(document.getElementById('btcss'))return;var st=document.createElement('style');st.id='btcss';st.textContent=
'.btg{display:flex;flex-wrap:wrap;justify-content:center;gap:18px 14px}.btg>.btr{flex:0 1 270px}'+
'.btr{display:flex;flex-direction:column;align-items:center;text-align:center;min-width:0}'+
'.btr-box{position:relative;width:100%;max-width:340px;aspect-ratio:640/630}'+
'.btr-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 8px 14px rgba(15,23,42,.18))}'+
'.btp{position:absolute;height:30%;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;cursor:pointer}'+
'.btcs{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-top:8px}.btc{display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:999px;font:700 13px var(--font-d);background:#fff;color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.12);cursor:pointer}.btc img{height:14px}.btc i{display:flex;color:#f5b301;animation:btDenyut 1.6s ease-in-out infinite}.btc.gold{background:#fff4cc;color:#6b4a00;box-shadow:inset 0 0 0 1.5px #f5c542}.btc.ok{background:#e6f4f1;color:#0f5b52}.btc.late{background:#fff1dc;color:#8a4b00}.btc.err{background:#ffe4e8;color:#9f1239}@keyframes btDenyut{50%{transform:scale(1.3)}}'+
'.btr .btp.kcl{height:25%}.btp img.t{height:100%;width:auto;display:block;transform-origin:50% 100%;animation:btIdle 3.2s ease-in-out infinite;filter:drop-shadow(0 3px 2px rgba(0,0,0,.25))}'+
'.btp .nm{position:absolute;z-index:50;top:100%;left:50%;transform:translateX(-50%);margin-top:1px;padding:1px 6px;border-radius:7px;font:700 10.5px/1.3 var(--font-d);white-space:nowrap;background:rgba(255,255,255,.92);color:var(--fg);box-shadow:0 1px 3px rgba(0,0,0,.15)}'+
'.btp.gold .nm{background:#f5c542;color:#4a3200}.btp.ok .nm{background:#0f766e;color:#fff}.btp.late .nm{background:#f59e0b;color:#fff}.btp.err .nm{background:#e11d48;color:#fff}'+
'.btp .ik{position:absolute;left:50%;transform:translateX(-50%);pointer-events:none}'+
'.btp .ik.st{height:15%;top:-17%;color:#f5b301;animation:btKilau 2.2s ease-in-out infinite}.btp .ik.st svg{height:100%;width:auto;display:block;filter:drop-shadow(0 0 4px rgba(255,200,0,.9))}'+
'.btp .ik.cr{height:8.5%;width:auto;top:-5.5%;animation:btSinar 2.4s ease-in-out infinite}'+
'.btr b.tn{margin-top:6px;font:800 17px var(--font-d);letter-spacing:.03em;text-transform:uppercase}.btr small{color:var(--fg-dim);font-size:14px}'+
'.btpg{position:relative;margin:14px auto 4px;width:100%;max-width:440px;aspect-ratio:560/550}.btpg.kecil{max-width:280px}'+
'.btpg video,.btpg>img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border-radius:18px}'+
'.btpg .btp{height:25%}.btpg .btp.j1{height:30%}.btpg .btp .nm{font-size:13px}.btpg.kecil .btp .nm{font-size:10px}'+
'.btp .ik.st.at{top:-21%}'+
'.btpg .rk{position:absolute;bottom:4%;left:0;right:0;text-align:center;font:800 13px var(--font-d);letter-spacing:.08em;color:#7a5600}'+
'.btpg.besar .j1 .ik.cr{animation:btTurun 1.4s cubic-bezier(.2,.8,.3,1.2) both,btSinar 2.4s 1.4s ease-in-out infinite}'+
'.btcf{position:absolute;inset:0;overflow:hidden;pointer-events:none;border-radius:18px}.btcf i{position:absolute;top:-6%;width:7px;height:11px;border-radius:2px;opacity:.9;animation:btCf linear infinite}'+
'.bth2{display:flex;align-items:center;gap:12px;justify-content:center;text-align:left;margin-top:4px}.bth2 img{width:46px;height:auto}.bth2 b{display:block;font:800 18px var(--font-d)}.bth2 small{color:var(--fg-dim)}'+
'@keyframes btIdle{0%,100%{transform:translateY(0) rotate(0)}50%{transform:translateY(-2.5%) rotate(.8deg)}}'+
'@keyframes btKilau{0%,100%{transform:translateX(-50%) scale(1);opacity:1}50%{transform:translateX(-50%) scale(1.18);opacity:.8}}'+
'@keyframes btSinar{0%,100%{filter:drop-shadow(0 0 2px rgba(255,210,80,.6))}50%{filter:drop-shadow(0 0 10px rgba(255,210,80,1))}}'+
'@keyframes btTurun{from{transform:translate(-50%,-260%) rotate(-12deg);opacity:0}to{transform:translateX(-50%);opacity:1}}'+
'@keyframes btCf{to{transform:translateY(1100%) rotate(540deg)}}'+
'@media (prefers-reduced-motion:reduce){.btp img.t,.btp .ik,.btcf i{animation:none!important}}';
document.head.appendChild(st)})();
/* posisi tengah kepala tiap gambar tokoh (persen dari lebar gambar), supaya mahkota dan bintang pas di atas kepala */
var BT_KPL=[0,36.7,44.6,47.3,36,50.8,43.5,56.2,39.8,37.7,49.6,37.4,42.9,54.7,39,60.2,43.5];
function btTokoh(m,x,y,kls,ikon,tanpaNama){
  var kp=BT_KPL[+m.tk]||45;
  return '<div class="btp '+btTone(m)+(kls?' '+kls:'')+'" data-bu="'+esc(m.u)+'" title="'+esc(m.n)+'" style="left:'+x.toFixed(1)+'%;top:'+y.toFixed(1)+'%">'+
   '<img class="t" alt="" loading="lazy" src="'+BTA+'tokoh'+(+m.tk||1)+'.webp" style="animation-delay:-'+((m.u.length*0.53)%3).toFixed(2)+'s">'+
   (m.juara?'<img class="ik cr" alt="" style="left:'+kp+'%" src="'+BTA+'mahkota.webp">':'')+(m.bintang&&/j\d/.test(kls||'')?'<span class="ik st'+(m.juara?' at':'')+'" style="left:'+kp+'%">'+BT_STAR.replace('width="14" height="14"','')+'</span>':'')+
   (tanpaNama?'':'<span class="nm">'+esc(kata(String(m.n).split(' ')[0],9))+'</span>')+'</div>';
}
/* Titik berdiri (persen dari gambar ruangan; titik = kaki). Semua di lantai kosong di depan rak/meja, rata tengah, tidak saling menutupi. */
function btTitik(n,ruang){
  var out=[],i;
  if(ruang==5){ /* ruangan kasir: etalase kaca di kanan, jadi baris depan dipakai dulu */
    if(n===1)return [[50,90]];
    var R=[[42,90],[58,90],[27,81],[50,97],[36,82]];
    for(i=0;i<n;i++)out.push(R[i%5]);return out;
  }
  if(n<=4){for(i=0;i<n;i++)out.push([50+(i-(n-1)/2)*17,81]);return out}
  var b=[[33,78],[50,78],[67,78]],d=n-3;
  for(i=0;i<3;i++)out.push(b[i]);
  for(i=0;i<d;i++)out.push([50+((i%3)-(Math.min(3,d)-1)/2)*17,i<3?91:97]);
  return out;
}
function btStore(nama,list,ruang){
  var n=list.length,h='';
  var T=btTitik(n,ruang),kecil=n>5;
  /* digambar dari belakang ke depan. Nama tidak di dalam ruangan, tapi di daftar di bawah nama toko (bintang ditampilkan di sana) */
  list.map(function(m,i){return {m:m,q:T[i]}}).sort(function(a,b){return a.q[1]-b.q[1]}).forEach(function(o){h+=btTokoh(o.m,o.q[0],o.q[1],kecil?'kcl':'',undefined,true)});
  var bintang=list.filter(function(m){return m.bintang}).length;
  var daftar=list.slice().sort(function(a,b){return (b.juara-a.juara)||(b.bintang-a.bintang)}).map(function(m){
    return '<span class="btc '+btTone(m)+'" data-bu="'+esc(m.u)+'">'+(m.juara?'<img alt="" src="'+BTA+'mahkota.webp">':m.bintang?'<i>'+BT_STAR.replace('width="14" height="14"','width="13" height="13"')+'</i>':'')+esc(kata(String(m.n).split(' ')[0],12))+'</span>'}).join('');
  return '<div class="btr"><div class="btr-box"><img class="btr-bg" alt="" loading="lazy" src="'+BTA+'ruang'+(+ruang||1)+'.webp">'+h+'</div>'+
   '<b class="tn">'+esc(kata(nama,22))+'</b><small>'+(n?n+' staff · '+bintang+' bintang':'Belum ada absen')+'</small>'+(n?'<div class="btcs">'+daftar+'</div>':'')+'</div>';
}
function btScene(D){
  var names=D.toko,R=D.ruang||{};
  if(!names.length)return '';
  var by={};names.forEach(function(t){by[t]=[]});
  D.baris.forEach(function(m){if(m.toko&&by[m.toko])by[m.toko].push(m)});
  return '<div class="btg" role="img" aria-label="Denah toko dengan bintang dan mahkota kehadiran bulan ini">'+names.map(function(t,i){return btStore(t,by[t],R[t]||(i%5)+1)}).join('')+'</div>';
}
/* Panggung juara: bulan berjalan kecil (juara sementara); bulan yang sudah lewat besar dengan video, mahkota turun, confetti */
function btPanggung(D){
  var top=D.baris.filter(function(m){return m.bintang}).slice(0,3);
  if(!top.length)return '';
  var lewat=D.bulan<D.bulanIni,pos=[[55,55,'j1'],[32.5,63.5,'j2'],[77,63.5,'j3']],h='';
  top.forEach(function(m,i){h+=btTokoh(m,pos[i][0],pos[i][1],pos[i][2])});
  var cf='';
  if(lewat){var w=['#f5c542','#0f766e','#e11d48','#38bdf8','#a855f7','#fff'];for(var i=0;i<28;i++)cf+='<i style="left:'+((i*37)%100)+'%;background:'+w[i%6]+';animation-duration:'+(3+(i%5)*.7).toFixed(1)+'s;animation-delay:-'+((i*0.41)%4).toFixed(2)+'s"></i>'}
  var bg=lewat?'<video autoplay muted loop playsinline preload="metadata" poster="'+BTA+'panggung.webp" aria-hidden="true"><source src="'+BTA+'panggung.webm" type="video/webm"><source src="'+BTA+'panggung.mp4" type="video/mp4"></video>':'<img class="bg" alt="" src="'+BTA+'panggung.webp">';
  return '<div class="btpg '+(lewat?'besar':'kecil')+'">'+bg+(lewat?'<div class="btcf">'+cf+'</div>':'')+h+'</div>';
}
function btInit(nm){return String(nm||'').split(' ').map(function(w){return w.charAt(0)}).join('').slice(0,2).toUpperCase()}
function btRow(m){
  var b='';
  if(m.juara)b+='<span class="badge ok">'+BT_CROWN+'Juara</span>';
  else if(m.bintang)b+='<span class="badge ok">'+BT_STAR+'Tanpa terlambat</span>';
  if(m.telat)b+='<span class="badge warn">Terlambat '+m.telat+'x</span>';
  if(m.tidak)b+='<span class="badge err">Tidak masuk '+m.tidak+' hari</span>';
  if(!b)b='<span class="badge">'+(m.masuk?'Belum cukup data':'Belum ada absen')+'</span>';
  var info='Masuk '+m.masuk+' hari'+(m.beruntun>1?' · '+m.beruntun+' hari tepat waktu beruntun':'')+(m.avg?' · rata-rata '+esc(m.avg):'')+(m.toko?' · '+esc(m.toko):'');
  return '<div class="person"><div class="top"><div class="who"><div class="ini">'+esc(btInit(m.n))+'</div><div style="min-width:0"><b>'+esc(m.n)+'</b><small class="mono">'+info+'</small></div></div><div class="badges">'+b+'</div></div></div>';
}
function btRowStaff(m){
  var b=m.juara?'<span class="badge ok">'+BT_CROWN+'Juara bulan ini</span>':m.bintang?'<span class="badge ok">'+BT_STAR+'Bintang</span>':'<span class="badge">Belum bintang</span>';
  var info='Masuk '+m.masuk+' hari'+(m.bintang&&m.beruntun>1?' · '+m.beruntun+' hari tepat waktu beruntun':'')+(m.avg?' · rata-rata '+esc(m.avg):'')+(m.toko?' · '+esc(m.toko):'');
  return '<div class="person"><div class="top"><div class="who"><div class="ini">'+esc(btInit(m.n))+'</div><div style="min-width:0"><b>'+esc(m.n)+'</b><small class="mono">'+info+'</small></div></div><div class="badges">'+b+'</div></div></div>';
}
function btHero(D,juara){
  var lewat=D.bulan<D.bulanIni;
  return juara
    ? btPanggung(D)+'<div class="bth2"><img alt="" src="'+BTA+'piala.webp"><div><b>'+esc(juara.n)+'</b><small>'+(lewat?'Juara kehadiran bulan ini':'Juara sementara · bulan masih berjalan')+' · '+juara.masuk+' hari masuk, tidak pernah terlambat'+(juara.avg?' · rata-rata masuk '+esc(juara.avg)+' WIB':'')+'</small></div></div>'
    : '<div class="empty" style="margin-top:12px">Belum ada bintang bulan ini. Bintang diberikan kepada staff yang tidak pernah terlambat masuk bulan ini.</div>';
}
function btNav(D){
  var p=D.bulan.split('-'),label=BLN[+p[1]-1]+' '+p[0],ini=D.bulan===D.bulanIni,sm=tp(D.sampai);
  return (D.arsip?'<div class="note info" style="margin-bottom:10px">'+svg('archive',18)+'<span><b>Bulan ini sudah diarsip.</b> Peringkat Bintang dibekukan saat diarsip, jadi tetap sama seperti hasil akhir bulan itu.</span></div>':'')+'<div class="wk-top"><div class="wk-nav"><button type="button" data-btn="-1" aria-label="Bulan sebelumnya">'+svg('chevl',26)+'</button><div><b>'+esc(label)+'</b><small>'+(ini?'Data sampai '+sm.d+' '+BLNP[sm.m-1]:'Satu bulan penuh')+'</small></div><button type="button" data-btn="1" aria-label="Bulan berikutnya"'+(ini?' disabled':'')+'>'+svg('chev',26)+'</button></div></div>';
}
function btPenjelasan(D){
  return '<div class="bt-jelas">'+
   '<div class="bt-j">'+BT_STAR.replace('width="14" height="14"','width="24" height="24"')+'<div><b>Bintang</b><small>Tidak pernah terlambat masuk kerja bulan ini.</small></div></div>'+
   '<div class="bt-j gold">'+BT_CROWN.replace('width="18" height="13"','width="26" height="18"')+'<div><b>Mahkota</b><small>Juara bulan ini: staff bintang dengan rata-rata jam masuk paling awal.</small></div></div></div>';
}
function btBody(D){
  var staff=!!D.staff;
  if(!D.baris.length)return '<div class="empty" style="margin-top:12px">Belum ada data absen pada bulan ini.</div>';
  var juara=D.baris.filter(function(m){return m.juara})[0];
  var nStar=D.baris.filter(function(m){return m.bintang}).length;
  var h=btHero(D,juara)+'<div style="margin-top:18px">'+btScene(D)+'</div>';
  if(staff){
    h+=btPenjelasan(D);
  }else{
    h+='<div class="bt-leg"><span><i class="k gold"></i>Juara (masuk paling awal)</span><span><i class="k ok"></i>Bintang: tidak pernah terlambat</span><span><i class="k late"></i>Pernah terlambat</span><span><i class="k err"></i>Ada hari tidak masuk</span><span><i class="k mute"></i>Belum cukup data</span></div>';
  }
  h+='<div class="row" style="margin-top:14px"><h2 style="margin:0;font:600 18px var(--font-d)">Peringkat Kehadiran</h2><span class="badge ok">'+BT_STAR+nStar+' bintang</span></div>'+
   '<div class="grid2" style="margin-top:8px">'+D.baris.map(function(m){return staff?btRowStaff(m):btRow(m)}).join('')+'</div>';
  if(staff){
    h+='<p style="font-size:14px;color:var(--fg-dim);margin:12px 2px">Bintang di atas, lalu urut dari rata-rata jam masuk paling awal. Ketuk foto di denah untuk melihat nama dan statusnya.</p>';
  }else{
    h+='<p style="font-size:14px;color:var(--fg-dim);margin:12px 2px">Bintang: tidak pernah terlambat masuk bulan ini. Juara: staff bintang dengan rata-rata jam masuk paling awal. Staff ditempatkan di toko yang paling sering dipakai untuk absen masuk bulan ini.'+(D.awal&&D.awal>D.mulai?' Catatan absen bulan ini baru ada sejak '+tp(D.awal).d+' '+BLNP[tp(D.awal).m-1]+', jadi hari sebelumnya tidak dihitung.':'')+'</p>';
  }
  return h;
}

/* ---------- kartu Bintang di halaman Absen staf (sama dengan updateBtPromo lama) ---------- */
export async function promo(el, go) {
  if (!el || Si.user?.peran !== 'staff') return;
  if (siapa !== Si.user?.u) { siapa = Si.user?.u; Object.assign(BT, { data: null, bulan: '', cache: {}, t: 0 }); }
  if (!BT.data || Date.now() - BT.t > 300000) { try { const d = await call('bintang_bulan', { p_bulan: '' }); BT.data = d; BT.bulan = d.bulan; BT.t = Date.now(); BT.cache[d.bulan] = d; } catch (e) { return; } }
  if (!el.isConnected) return;
  const D = BT.data, me = Si.user?.u, mine = D.baris.find(m => m.u === me), juara = D.baris.find(m => m.juara), seen = !!(A.lihat && A.lihat.bt);
  const status = !mine ? '' : mine.juara ? 'Kamu juara bulan ini' : mine.bintang ? 'Kamu sudah dapat bintang bulan ini' : 'Belum dapat bintang bulan ini';
  el.hidden = false;
  el.innerHTML = '<button type="button" class="bt-promo" data-go="bintang"><span class="bt-pic">' + (mine && mine.juara ? BT_CROWN.replace('width="18" height="13"', 'width="26" height="18"') : svg('star', 24)) + '</span><span class="bt-pt"><b>Bintang Kehadiran</b><small>' + (juara ? 'Juara bulan ini: ' + esc(juara.n) : 'Belum ada juara bulan ini') + '</small>' + (status ? '<small>' + esc(status) + '</small>' : '') + '</span><span class="bt-pgo">' + svg('chev', 22) + '</span>' + (seen ? '' : '<i class="nd nd-card" aria-hidden="true"></i>') + '</button>';
  el.onclick = e => { if (e.target.closest('[data-go]')) go('bintang'); };
}
