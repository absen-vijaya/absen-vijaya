// FITUR REKAP (admin) · tab HARI INI + pengatur tab. Tampilan sama dengan aplikasi lama (JS_Rekap + mskAdmin).
// Tab lain di file sendiri: mingguan.js (+ excel.js), foto.js, bukti.js. Tab BINTANG memakai tampilan menu Bintang (fitur/bintang/bintang.js).
import { S, call } from '../../js/inti.js';
import { $, esc, svg, A, nowMs, wib, dow, openSheet, closeSheet, ymdWib, bayangan } from '../../js/ui.js';
import { R, tabs, fmtTgl, ambilFoto, bangunkanFoto } from './bersama.js';
import * as WK from './mingguan.js';
import * as FT from './foto.js';
import * as BK from './bukti.js';
import { merah, wajibMasuk, hbKelas, hbInfo, hbButuh } from '../../js/hb.js';

const ASET = 'https://absen-vijaya-aset.pages.dev/';
let el = null, D = null, RK = 'semua', rkT = null;

/* ---------- dipanggil kerangka aplikasi ---------- */
export function buka(e) {
  el = e;
  if (!el._rk) { el._rk = 1; el.addEventListener('click', klik); el.addEventListener('input', ev => WK.input(ev)); }
  WK.pasang(el); FT.pasang(el, lihatFoto); BK.pasang(el, lihatFoto);
  bangunkanFoto();   // server foto sudah siap saat tab Foto dibuka
  bukaTab();
}
export function tutup() { clearInterval(rkT); }
export async function perbarui() {
  if (R.tab === 'minggu') { if (!(await WK.muat())) throw {}; }
  else if (R.tab === 'foto') { if (!(await FT.muat())) throw {}; }
  else if (R.tab === 'bintang') { const m = await import('../bintang/bintang.js'); if (!(await m.muatUlang())) throw {}; }
  else if (R.tab === 'bukti') { if (!(await BK.muat())) throw {}; BK.jumlah(); }
  else if (R.tab === 'hari') { if (!(await muat())) throw {}; }
}

function bukaTab() {
  clearInterval(rkT);
  if (R.tab === 'minggu') return WK.buka();
  if (R.tab === 'foto') return FT.buka();
  if (R.tab === 'bukti') return BK.buka();
  if (R.tab === 'bintang') { el.innerHTML = tabs(); import('../bintang/bintang.js').then(m => { if (A.page === 'rekap' && R.tab === 'bintang') m.tampilDi(el, tabs); }, () => { el.innerHTML = tabs() + '<div class="empty">Bintang gagal dimuat. Periksa sinyal lalu tekan Perbarui.</div>'; }); return; }
  D ? gambar() : skHari();
  muat();
  rkT = setInterval(() => { if (A.page === 'rekap' && R.tab === 'hari' && S.tok && !document.hidden) muat(); }, 60000);
}

/* ---------- HARI INI ---------- */
async function muat() {
  BK.jumlah();   // lencana merah ikut diperbarui tiap Hari Ini dimuat (tiap 60 detik)
  try { D = await call('rekap_hari'); }
  catch (e) {
    if (!D && R.tab === 'hari' && A.page === 'rekap') el.innerHTML = tabs() + `<div class="empty">${esc(e.pesan || 'Rekap belum bisa dimuat.')}<br><button class="btn sm" data-rkretry="1" style="margin-top:10px">Coba lagi</button></div>`;
    return false;
  }
  gambar(); return true;
}
function skHari() {   // (1.6.2) tampilan asli + data contoh, dijadikan bayangan
  const o = { n: 'Memuat nama', u: '-', cek: [], ist: '', kor: false, auto: false, late: false, luar: false, maaf: false, toko: '', jarak: null, libur: false, masuk: '', state: 'belum', pulang: '', lamaIst: null, lateMin: 0 };
  D = { hit: { belum: 4, libur: 0, tepat: 0, total: 4, istirahat: 0, terlambat: 0 }, tgl: ymdWib(nowMs()), auto: '20:30', batas: 60, jamMasuk: '08:00', laporan: null, daftar: [1, 2, 3, 4].map(i => Object.assign({}, o, { u: '-' + i })) };
  try { gambar(); bayangan(el, '.tabs2,style'); } finally { D = null; }
}
const mskKartu = (teks, c) => `<section class="card msk c${c}"><span class="mskv" aria-hidden="true"></span><div class="mb">${esc(teks)}</div></section>`;
const akhirBulan = (t, g) => { const p = t.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + g)); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate() === d.getUTCDate(); };
function mskAdmin() {
  const h = D.hit, n = String(S.user?.nama || '').split(' ')[0], t = D.tgl, over = D.daftar.filter(x => x.state === 'istirahat' && x.lamaIst > D.batas).length;
  if (over) return mskKartu(over + ' staff istirahat melebihi ' + D.batas + ' menit. Coba dicek ya, ' + n + '.', 3);
  if (h.belum) return mskKartu('Halo ' + n + '! Masih ada ' + h.belum + ' staff yang belum absen hari ini.', 3);
  if (dow(t) === 3) return mskKartu('Hari ini Kamis, waktunya cek kartu gaji lalu tandai sudah dibayar.', 1);
  if (akhirBulan(t, 0)) return mskKartu('Hari ini akhir bulan. Jangan lupa cetak gaji untuk tutup bulan.', 5);
  if (akhirBulan(t, 1)) return mskKartu('Besok akhir bulan. Siap-siap cetak gaji untuk tutup bulan ya.', 5);
  if (h.terlambat) return mskKartu('Semua sudah absen. Ada ' + h.terlambat + ' staff yang terlambat hari ini.', 4);
  return mskKartu('Semua staff sudah absen tepat waktu. Hari ini aman, ' + n + '!', 2);
}
let MV = null;   // video kecil maskot: satu video saja, dipindah ke kartu baru supaya tidak diunduh ulang
function pasangMaskot() {
  const w = el.querySelector('.mskv:empty'); if (!w) return;
  if (!MV) { MV = document.createElement('video'); Object.assign(MV, { muted: true, defaultMuted: true, loop: true, autoplay: true, playsInline: true, preload: 'auto', poster: ASET + 'ippo-beranda.jpg', src: ASET + 'ippo-beranda.mp4' }); MV.setAttribute('muted', ''); MV.setAttribute('playsinline', ''); }
  w.appendChild(MV); MV.play()?.catch?.(() => {});
}
function gambar() {
  if (A.page !== 'rekap' || R.tab !== 'hari' || !D) return;
  const hit = D.hit, total = D.daftar.length, over = D.daftar.filter(x => x.state === 'istirahat' && x.lamaIst > D.batas).length;
  const tile = (t, v, sub, col, ex) => `<div class="tile2"><div class="t"><span>${t}</span><span class="beacon" style="color:${col}"></span></div><div class="v" style="color:${col}">${v}${ex}</div><div class="s" style="color:${col}">${sub}</div></div>`;
  const f = D.daftar.filter(x => RK === 'semua' || (RK === 'terlambat' && x.late) || (RK === 'istirahat' && x.state === 'istirahat') || (RK === 'belum' && x.state === 'belum') || (RK === 'libur' && x.state === 'libur'));
  hbButuh([D.tgl], gambar);
  const hbHariIni = (merah(D.tgl) || wajibMasuk(D.tgl)) ? '<div class="hbbanner ' + (merah(D.tgl) ? hbKelas(merah(D.tgl)) : 'hb-x') + '">' + hbInfo(D.tgl, 'Hari ini · ') + '</div>' : '';
  el.innerHTML = tabs() + `<div class="row"><div><h1 style="margin:0;font:600 22px var(--font-d);display:flex;align-items:center;gap:8px">Monitoring Tim <span class="badge teal">LIVE</span></h1><div class="dim" style="font-size:14.5px;margin-top:2px">${esc(fmtTgl(D.tgl))} · diperbarui ${esc(wib(nowMs()).slice(0, 5))} WIB</div></div><span class="badge">${svg('users', 14)}${total} orang</span></div>` + hbHariIni +
    mskAdmin() + '<div class="tiles">' + tile('Tepat Waktu', hit.tepat, (total ? Math.round(hit.tepat / total * 100) : 0) + '% masuk tepat waktu', 'var(--ok)', ' <small>/ ' + total + '</small>') + tile('Terlambat', hit.terlambat, 'Setelah ' + esc(D.jamMasuk || '08:00') + ' WIB', 'var(--err)', ' <small>staff</small>') +
    tile('Sedang Istirahat', hit.istirahat, over ? over + ' melebihi batas ' + D.batas + ' menit' : 'Semua dalam batas', 'var(--secondary)', ' <small>staff</small>') + tile('Belum Absen', hit.belum, (hit.belum ? 'Belum ada catatan masuk' : 'Semua sudah absen') + (hit.libur ? ' · ' + hit.libur + ' libur' : ''), 'var(--fg-dim)', ' <small>staff</small>') + '</div>' +
    `<div class="grid2"><section class="card tg"><div class="head"><div class="ico">${svg('send', 20)}</div><div><b>Telegram ke admin</b><div class="dim" style="font-size:14px">Ringkasan harian dikirim ${esc(D.laporan || '-')} WIB. Peringatan istirahat dikirim sekali per staff per hari.</div></div></div>` +
    (over ? `<div class="alertbox">${svg('warn', 18)}<span><b>Perhatian:</b> ${over} staff sedang melebihi istirahat ${D.batas} menit.</span></div>` : '') + '</section>' +
    `<section class="card flat"><div class="eyebrow">Pulang Otomatis</div><p style="margin:6px 0 0;font-size:15px" class="dim">Pukul ${esc(D.auto || '20:30')}, staff yang belum absen pulang dicatat pulang dan ditandai. Hasilnya muncul di Riwayat. Tidak ada pesan Telegram khusus.</p></section></div>` +
    '<div class="row"><h2 style="margin:0;font:600 18px var(--font-d)">Daftar Kehadiran</h2></div>' +
    '<div class="chips">' + [['semua', 'Semua (' + total + ')'], ['terlambat', 'Terlambat (' + hit.terlambat + ')'], ['istirahat', 'Istirahat (' + hit.istirahat + ')'], ['belum', 'Belum absen (' + hit.belum + ')'], ['libur', 'Libur (' + (hit.libur || 0) + ')']].map(c => `<button class="chip" data-rk="${c[0]}" aria-pressed="${RK === c[0]}">${c[1]}</button>`).join('') + '</div>' +
    (f.length ? '<div class="grid2">' + f.map(orang).join('') + '</div>' : '<div class="empty">Tidak ada staff pada filter ini.</div>');
  pasangMaskot();
}
const SBB = { sinyal: 'sinyal putus', server: 'sistem sedang ramai', kamera: 'kamera ditolak', wajah: 'cek wajah gagal', siap: 'pemeriksa wajah belum siap (sinyal lemah)', nol: 'wajah tak terlihat', gelap: 'terlalu gelap', tutup: 'wajah tertutup', posisi: 'posisi wajah belum pas', lokasi: 'lokasi belum terbaca', lain: 'gagal' };
function orang(x) {
  const badge = x.state === 'libur' ? '<span class="badge warn">Libur Hari Ini</span>' : x.state === 'belum' ? '<span class="badge">Belum Absen</span>' : (x.late ? `<span class="badge err">Terlambat ${x.lateMin} menit</span>` : `<span class="badge ok">${x.maaf ? 'Telat Dimaafkan' : 'Tepat Waktu'}</span>`);
  const cek = x.cek && x.cek.length, over = x.lamaIst > D.batas;
  let st = '';
  if (x.state === 'istirahat') st = `<span class="badge ${over ? 'err' : 'info'}">${over ? 'Melebihi Batas · ' + x.lamaIst + ' menit' : 'Istirahat'}</span>`;
  else if (x.state === 'pulang') st = `<span class="badge ${x.auto ? 'warn' : 'mute'}">${x.auto ? 'Pulang Otomatis' : 'Sudah Pulang ' + esc(x.pulang)}</span>`;
  const ini = esc(x.n.split(' ').map(w => w.charAt(0)).join('').slice(0, 2));
  return `<div class="person"><div class="top"><div class="who"><div class="ini">${ini}</div><div style="min-width:0"><b>${esc(x.n)}</b><small class="mono">${x.masuk ? 'Masuk ' + esc(x.masuk) + ' WIB' + (x.ist ? ' · istirahat ' + esc(x.ist) : '') : (x.libur ? 'Libur, tidak perlu absen' : 'Belum ada catatan')}</small></div></div><div class="badges">${badge}${x.state === 'belum' && x.coba ? `<span class="badge warn">${svg('warn', 14)}Sudah mencoba</span>` : ''}${cek ? `<span class="badge warn">${svg('warn', 14)}Perlu dicek</span>` : ''}</div></div>` +
    (x.state === 'belum' && x.coba ? `<ul class="ftwhy"><li>${svg('warn', 15)}<span>Sudah mencoba ${x.coba.n}x, belum berhasil · terakhir ${esc(x.coba.jam)} (${esc(SBB[x.coba.jenis] || 'gagal')})</span></li></ul>` : '') +
    (cek ? '<ul class="ftwhy">' + x.cek.map(t => `<li>${svg('warn', 15)}<span>${esc(t)}</span></li>`).join('') + '</ul>' : '') +
    (x.masuk ? `<div class="meta"><span style="display:flex;align-items:center;gap:5px;color:${x.luar ? 'var(--warn)' : 'var(--fg-dim)'}">${svg('pin', 14)}${x.kor ? 'Koreksi Admin' : (x.luar ? 'Di Luar Area' : 'Di Area') + ' · ' + esc(x.toko || '-') + (x.jarak != null ? ' · ' + x.jarak + ' m' : '')}</span><span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">${st}${x.kor ? '' : `<span style="display:flex;align-items:center;gap:4px;color:var(--ok)">${svg('camera', 14)}Selfie Tersimpan</span>`}</span></div>` : '') + '</div>';
}

/* ---------- klik (satu pintu untuk semua tab) ---------- */
function klik(e) {
  const tb = e.target.closest('[data-rktab]');
  if (tb) { R.tab = tb.dataset.rktab; return bukaTab(); }
  if (e.target.closest('[data-rkretry]')) { el.innerHTML = tabs() + skHari(); return muat(); }
  if (WK.klik(e, () => { D = null; }) || FT.klik(e) || BK.klik(e)) return;
  const b = e.target.closest('[data-rk]'); if (!b) return;
  RK = b.dataset.rk; gambar();
}

/* ---------- foto besar (sama dengan lihatFoto lama) ---------- */
async function lihatFoto(id, jenis) {
  openSheet(`<h3>${svg('camera', 22)}Selfie ${jenis === 'masuk' ? 'Masuk' : 'Pulang'}</h3><div class="empty"><span class="spin"></span> Memuat foto…</div><div class="btnrow"><button class="btn flex1" id="fotoTutup">Tutup</button></div>`);
  $('#fotoTutup').onclick = closeSheet;
  try {
    const d = await ambilFoto([{ id, j: jenis }], false), src = d[id + ':' + jenis];
    if ($('#sheetwrap').hidden) return;
    const box = $('#sheet .empty');
    if (box) box.outerHTML = src && src !== 'x' ? `<img class="fotoview" alt="Selfie tersimpan" src="${src}">` : '<div class="empty">Foto tidak bisa dimuat.</div>';
  } catch (er) { const b = $('#sheet .empty'); if (b) b.textContent = er.pesan || 'Foto tidak bisa dimuat.'; }
}
