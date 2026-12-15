// FITUR ABSEN (staf) · halaman Beranda Absen: tampilan sama dengan aplikasi lama (JS_Absen + JS_Maskot).
// Alur masuk/pulang: lokasi → catat jam tekan (absen_mulai) → kirim selfie ke penerima foto (Apps Script) → absen (Supabase).
import { S, call, setSesi, buka as bukaInti } from '../../js/inti.js';
import { CONFIG } from '../../js/config.js';
import { $, esc, svg, I, A, nowMs, fD, hm, pad, uuid, devId, ymdWib, ymdAdd, dow, toast, titikMenu } from '../../js/ui.js';
import { merah, wajibMasuk, hbChip, hbKelas, hbJenis, hbButuh } from '../../js/hb.js';
import { X, lapor } from './keadaan.js';
import { locInfo, getPos, gpsProg, refreshPos, mountMap, lepasPeta } from './lokasi.js';
import { muatCoba, kotakCoba } from './bukti.js';
import { CAM, camHost, startCam, stopCam, ambilFoto, pasangFile, fotoKecil, faceSt, FMSG, faceLoad, tipHtml } from './kamera.js';
import { izinHtml } from './izin.js';

const STEP = ['Belum', 'Kerja', 'Istirahat', 'Pulang'], JUDUL = { masuk: 'Absen masuk', istirahat: 'Istirahat', selesai: 'Selesai istirahat', pulang: 'Absen pulang' };
const ASET = 'https://absen-vijaya-aset.pages.dev/';
let el = null, nav = {};
const stepIdx = () => ({ belum: 0, kerja: 1, istirahat: 2, pulang: 3 }[A.day.state] || 0);
const hariKerja = () => !A.set.hari || A.set.hari[(new Date(A.tgl + 'T00:00:00Z').getUTCDay() + 6) % 7] !== 0;

/* ---------- kerangka loading: bentuk sama dengan beranda asli (kelas & teks contoh), jadi saat data datang tidak bergeser ---------- */
const PROMO_SK = '<div class="skel" aria-hidden="true"><button type="button" class="bt-promo"><span class="bt-pic">' + svg('star', 24) + '</span><span class="bt-pt"><b>Bintang Kehadiran</b><small>Juara bulan ini: memuat</small><small>Memuat bintang bulan ini</small></span><span class="bt-pgo">' + svg('chev', 22) + '</span></button></div>';
const skBeranda = () => '<span class="sr">Memuat…</span><div id="btPromo">' + PROMO_SK + '</div><div class="cols skel" aria-hidden="true"><div class="col">' +
  '<section class="card"><div class="hello"><div><div class="live"><span class="beacon"></span>WIB · Server aktif</div><h1>Memuat nama</h1><p>Staff · memuat tanggal hari ini</p></div><div style="text-align:right"><span class="pill">Memuat</span><div class="dim" style="font-size:13px;margin-top:6px">Masuk 08:00 · toleransi 0 menit</div></div></div>' +
  '<div class="steps">' + STEP.map(s => '<span>' + s + '</span>').join('') + '</div><div class="btnrow" style="margin-top:12px"><button class="btn sm">' + svg('key', 15) + 'Ganti kode saya</button></div></section>' +
  '<section class="card msk c1"><span class="mskv"></span><div class="mb">Memuat sapaan hari ini untuk kamu.</div></section>' +
  '<section class="card"><div class="row"><h2>' + I('target', 18) + 'Posisi Anda</h2><span class="badge">Menunggu lokasi</span></div><div class="mapbox" style="height:180px"></div></section>' +
  '</div><div class="col"><section class="acts"><button class="hero in">' + svg('login', 26) + '<span>ABSEN MASUK</span></button></section></div></div>';

/* ---------- bagian yang dipanggil kerangka aplikasi ---------- */
export async function buka(e, n) {
  el = e; nav = n; X.gambar = gambar;
  if (!$('#selfieFile')) document.body.insertAdjacentHTML('beforeend', '<input type="file" id="selfieFile" accept="image/*" capture="user" hidden>');
  pasangFile(); faceLoad();   // pemeriksa wajah disiapkan sejak menu dibuka (1.8.10)
  if (!A.tgl) { el.innerHTML = skBeranda(); try { await muat(); } catch (x) { return gagalMuat(x); } }
  else if (Date.now() - A.lastLoad > 15000) muat().then(gambar, () => {});
  gambar();
  if (X.gps.st !== 'wait' && (!X.pos || Date.now() - X.pos.ts > 60000)) refreshPos();
}
export function tutup() { stopCam(); lepasPeta(); }
export const sibuk = () => !!X.busy;
export async function perbarui() { await muat(); gambar(); refreshPos(); }
export function tik() {   // tiap detik
  if (A.page !== 'absen') return;
  if (Date.now() - A.lastLoad > 20000 && ymdWib(nowMs()) !== A.tgl) { A.lastLoad = Date.now(); muat().then(gambar, () => {}); }
  if (A.day.state !== 'istirahat') return;
  const rem = sisa();
  if (rem < 0 && !X.over) { X.over = true; gambar(); try { navigator.vibrate?.([300, 150, 300]); } catch (e) { /* abaikan */ } bunyi(); return; }
  const tm = $('#tm'); if (!tm) return;
  const a = Math.abs(rem); tm.textContent = (rem < 0 ? '+' : '') + pad(Math.floor(a / 60)) + ':' + pad(Math.floor(a % 60));
  const rc = $('#ringc'); if (rc) rc.setAttribute('stroke-dashoffset', (138.2 * (1 - Math.max(0, Math.min(1, rem / (A.set.batas * 60))))).toFixed(1));
}
function gagalMuat(x) { if (!S.tok) return; el.innerHTML = `<section class="card"><div class="note err">${svg('warn', 18)}<span>${esc(x.pesan || 'Beranda gagal dimuat.')} Tekan Perbarui untuk mencoba lagi.</span></div></section>`; }
async function muat() {
  const B = await call('beranda');
  Object.assign(A, { off: B.server.ms - Date.now(), set: B.set, toko: B.toko, day: B.hariIni, tgl: B.server.tgl, tutup: B.tutup, libur: !!B.libur, wajib: B.wajib || [], lastLoad: Date.now(), lihat: B.lihat || { bt: false, wmBaru: false } });
  titikMenu('bintang', !A.lihat.bt); titikMenu('libur', !!A.lihat.wmBaru);   // titik merah menu: Bintang belum dibuka, tanggal WAJIB MASUK baru
  hbButuh([A.tgl, ymdAdd(A.tgl, 366)], gambar);
  X.over = false;
  muatCoba().then(gambar);   // bukti percobaan: tidak menahan tampilan beranda
}

/* ---------- kartu-kartu (sama dengan versi lama) ---------- */
function statePill() {
  const d = A.day;
  if (d.state === 'belum') return '<span class="pill"><span class="beacon"></span>Belum Masuk</span>';
  if (d.state === 'kerja') return '<span class="pill teal"><span class="beacon"></span>Sedang Bekerja</span>';
  if (d.state === 'istirahat') return '<span class="pill ok"><span class="beacon"></span>Jeda Istirahat</span>';
  return '<span class="pill mute">' + (d.auto ? 'Pulang Otomatis' : 'Sudah Pulang') + '</span>';
}
const mskKartu = (teks, c) => '<section class="card msk c' + c + '"><span class="mskv" aria-hidden="true"></span><div class="mb">' + esc(teks) + '</div></section>';
function mskStaff() {
  const d = A.day, n = String(S.user?.nama || '').split(' ')[0], st = d.state;
  if (!hariKerja() && st === 'belum') return mskKartu('Hari ini bukan hari kerja. Selamat istirahat, ' + n + '!', 5);
  if (A.libur && st === 'belum') return mskKartu('Hari ini kamu libur, ' + n + '. Istirahat yang cukup ya!', 5);
  if (st === 'pulang') return mskKartu('Kerja bagus hari ini, ' + n + '! Hati-hati di jalan pulang.', 6);
  if (st === 'istirahat') return mskKartu('Selamat istirahat, ' + n + '. Jangan lupa tekan Selesai Istirahat ya.', 1);
  if (st === 'kerja') return d.late ? mskKartu(n + ', hari ini terlambat ' + d.lateMin + ' menit. Besok berangkat lebih pagi ya.', 3) : mskKartu('Mantap, ' + n + '! Kamu datang tepat waktu hari ini. Semangat!', 2);
  if (A.tutup) return mskKartu('Waktu absen hari ini sudah ditutup. Kalau ada kendala, hubungi admin ya.', 3);
  if (wajibMasuk(A.tgl)) return mskKartu('Hari ini tanggal merah, tapi wajib masuk ya. Terima kasih sudah datang, ' + n + '!', 4);
  return mskKartu('Selamat datang, ' + n + '! Yuk absen dulu sebelum jam ' + (A.set.jamMasuk || '08:00') + ' ya.', 1);
}
// Pengumuman tanggal WAJIB MASUK (sama dengan wajibCard lama)
const BLNP = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'], HARI3 = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
function wajibCard() {
  if (!A.wajib || !A.wajib.length) return '';
  const t = A.tgl, b = ymdAdd(t, 1);
  return '<section class="card wmcard" aria-label="Pengumuman wajib masuk"><div class="wmhead"><span class="wmico">' + svg('lock', 20) + '</span><div><b>Wajib masuk, tidak ada yang libur</b><small>Ditandai admin untuk tanggal berikut.</small></div></div><div class="wmlist">' +
    A.wajib.map(w => {
      const m = w.j ? { j: w.j, n: w.n } : null, p = w.tgl.split('-'), kapan = w.tgl === t ? ' · hari ini' : (w.tgl === b ? ' · besok' : '');
      return '<div class="wmrow ' + (m ? hbKelas(m) : 'hb-x') + '"><span class="d"><small>' + HARI3[dow(w.tgl)] + '</small><b>' + (+p[2]) + '</b><em>' + BLNP[+p[1] - 1] + '</em></span>' +
        '<span class="tx"><small class="hbjenis">' + esc((m ? hbJenis(m) + ' · Ditutup admin' : 'Ditutup admin') + kapan) + '</small><b class="hbnama">' + esc(m ? w.n : 'Tanggal biasa') + '</b></span></div>';
    }).join('') + '</div><button class="btn" type="button" data-act="kelibur">' + svg('cal', 18) + 'Lihat Jadwal Libur</button></section>';
}
let MV = null;   // video kecil beranda: satu video saja, dipindah ke kartu baru supaya tidak diunduh ulang
function pasangMaskot() {
  const w = el.querySelector('.mskv:empty'); if (!w) return;
  if (!MV) { MV = document.createElement('video'); Object.assign(MV, { muted: true, defaultMuted: true, loop: true, autoplay: true, playsInline: true, preload: 'auto', poster: ASET + 'ippo-beranda.jpg', src: ASET + 'ippo-beranda.mp4' }); MV.setAttribute('muted', ''); MV.setAttribute('playsinline', ''); }
  w.appendChild(MV); MV.play()?.catch?.(() => {});
}
function selfieMode() {
  if (A.day.state === 'belum') return (A.tutup || !hariKerja() || A.libur) ? null : 'masuk';
  return A.day.state !== 'pulang' && X.selfieFor === 'pulang' ? 'pulang' : null;
}
function selfieCard() {
  const m = selfieMode(); if (!m) return '';
  const pul = m === 'pulang', ph = !!X.photo, fs = faceSt();
  let note = X.cam.st === 'file' && X.cam.msg && !ph ? '<p class="cap warnc">' + esc(X.cam.msg) + '</p>' + (X.cam.izin ? izinHtml('kamera') : '') : '';
  if (ph && X.photoWarn) note += '<p class="cap warnc">' + esc(X.photoWarn) + '</p>';
  if (!ph) note += '<div id="wtip">' + tipHtml() + '</div><p class="cap warnc">Lepas helm, masker, dan topi. Pasang wajah di dalam bingkai sampai garisnya hijau, lalu tekan Ambil Foto.</p>';
  const ulang = X.cam.ulang && X.cam.st === 'file' && !ph;
  return '<section class="card" id="selfie"><div class="row"><h2>' + I('camera', 18) + 'Selfie Absen ' + (pul ? 'Pulang' : 'Masuk') + '</h2><span class="badge">Dikompres otomatis</span></div>' +
    '<div class="finder' + (ph ? ' shot' : (fs === 'ok' ? ' fok' : (fs ? ' fbad' : ''))) + '"><div id="camslot"></div>' + (ph ? '<img class="shotimg" alt="Hasil selfie" src="' + X.photo + '">' : '') +
    '<div class="ret a"></div><div class="ret b"></div><div class="ret c"></div><div class="ret d"></div>' +
    (ph ? '' : '<svg class="fhead" viewBox="0 0 200 260" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M100 22c-38 0-58 28-58 66 0 44 26 84 58 84s58-40 58-84c0-38-20-66-58-66z"/><path d="M26 262c7-40 38-62 74-62s67 22 74 62"/></svg>') +
    '<div class="tag" style="color:' + (ph ? 'var(--ok)' : 'var(--fg)') + '">' + (ph ? svg('checkc', 15) + 'Selfie Tersimpan' : svg('camera', 15) + '<span class="ftag">' + (X.cam.st === 'wait' ? 'Menyalakan kamera…' : (fs ? FMSG[fs] : 'Pasang wajah di dalam bingkai')) + '</span>') + '</div>' +
    '<div class="shotflash"></div></div>' + note +
    (ulang ? '<div class="btnrow"><button class="btn primary flex1" data-act="camulang">' + svg('camera', 18) + 'Buka Kamera Lagi</button></div><p class="cap">Tombol Ambil Foto di bawah memakai kamera bawaan HP. Di sebagian HP Android, halaman bisa terbuka ulang dan foto hilang.</p>' : '') +
    '<div class="btnrow"><button class="btn ' + (ulang ? '' : 'primary ') + 'flex1" data-act="photo">' + svg('camera', 18) + (ph ? 'Ambil Ulang' : 'Ambil Foto') + '</button>' + (pul ? '<button class="btn" data-act="cancelselfie">Batal</button>' : '') + '</div>' +
    '<p class="cap">Wajah hanya diperiksa di HP ini supaya terlihat jelas. Tidak dicocokkan dengan siapa pun.</p></section>';
}
const sisa = () => !A.day.istMs ? A.set.batas * 60 : A.set.batas * 60 - (nowMs() - A.day.istMs) / 1000;
function breakCard() {
  const d = A.day, b = A.set.batas;
  if (d.state === 'istirahat') {
    const rem = sisa(), over = rem < 0, a = Math.abs(rem), frac = Math.max(0, Math.min(1, rem / (b * 60)));
    return '<section class="card brk' + (over ? ' over' : '') + '" id="brk"><div class="ring"><svg class="r" width="52" height="52" viewBox="0 0 52 52"><circle cx="26" cy="26" r="22" fill="none" stroke="var(--s-highest)" stroke-width="4"/><circle id="ringc" cx="26" cy="26" r="22" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="138.2" stroke-dashoffset="' + (138.2 * (1 - frac)).toFixed(1) + '"/></svg>' + svg('coffee', 20) + '</div>' +
      '<div style="min-width:0;flex:1"><h3>Jatah Istirahat ' + b + ' Menit</h3><p>Dimulai ' + hm(d.ist) + ' WIB. Dihitung dari jam server.</p></div>' +
      '<div class="timer"><span id="tm">' + (over ? '+' : '') + pad(Math.floor(a / 60)) + ':' + pad(Math.floor(a % 60)) + '</span><small id="tml">' + (over ? 'Melebihi batas' : 'Menit tersisa') + '</small></div>' +
      (over ? '<div class="alarm" style="flex-basis:100%">' + svg('bell', 18) + 'Waktu istirahat habis. Tekan Selesai Istirahat.</div>' : '') + '</section>';
  }
  const txt = d.selesai ? 'Istirahat ' + d.istMenit + ' menit · ' + (d.istStatus === 'Normal' ? 'Normal' : d.istStatus) : 'Belum dimulai. Batas ' + b + ' menit.';
  return '<section class="card flat"><div class="brk"><div style="display:flex;gap:12px;align-items:center"><div class="ring" style="color:var(--fg-dim)">' + svg('coffee', 22) + '</div><div><h3>Jatah Istirahat ' + b + ' Menit</h3><p>' + esc(txt) + '</p></div></div></div></section>';
}
function bunyi() { try { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = new C(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination); g.gain.value = .15; o.start(); setTimeout(() => { o.stop(); c.close(); }, 500); } catch (e) { /* abaikan */ } }
function buttons() {
  const d = A.day, st = d.state, bz = X.busy, off = !hariKerja() || (A.libur && st === 'belum');
  const lbl = (k, t) => bz === k ? '<span class="spin"></span><span>' + esc(X.busyMsg || 'Memproses…') + '</span>' : t;
  return '<section class="acts" aria-label="Tombol absen">' +
    '<button class="hero in' + (bz === 'masuk' ? ' busy' : '') + '" data-act="masuk"' + (st !== 'belum' || bz || off ? ' disabled' : '') + '>' + lbl('masuk', svg('login', 26) + '<span>ABSEN MASUK</span>') + '</button>' +
    '<button class="act" data-act="istirahat"' + (st !== 'kerja' || d.ist || bz ? ' disabled' : '') + '><span class="tile">' + (bz === 'istirahat' ? '<span class="spin"></span>' : svg('coffee', 20)) + '</span><span><b>Istirahat</b><small>' + (bz === 'istirahat' ? esc(X.busyMsg || '') : 'Mulai jeda ' + A.set.batas + ' menit') + '</small></span></button>' +
    '<button class="act" data-act="selesai"' + (st !== 'istirahat' || bz ? ' disabled' : '') + '><span class="tile">' + (bz === 'selesai' ? '<span class="spin"></span>' : svg('timer', 20)) + '</span><span><b>Selesai Istirahat</b><small>' + (bz === 'selesai' ? esc(X.busyMsg || '') : 'Kembali bekerja') + '</small></span></button>' +
    '<button class="hero out" data-act="pulang"' + ((st !== 'kerja' && st !== 'istirahat') || bz ? ' disabled' : '') + '>' + lbl('pulang', svg('logout', 24) + '<span>ABSEN PULANG</span>') + '</button></section>';
}
function logCard() {
  const d = A.day;
  const row = (label, t, cls, note) => '<li class="' + (t ? 'done ' + (cls || '') : '') + '"><span class="l"><span class="dot"></span><span>' + label + (note ? ' <span class="dim">· ' + esc(note) + '</span>' : '') + '</span></span><span class="mono dim">' + (t ? hm(t) : '--:--') + '</span></li>';
  const istTxt = d.selesai ? (d.istMenit + ' menit, ' + (d.istStatus === 'Normal' ? 'normal' : d.istStatus.toLowerCase())) : (d.ist ? 'berjalan' : '');
  return '<section class="card"><div class="row"><span class="eyebrow">Log presensi hari ini</span><span class="dim" style="font-size:14px">' + esc(fD.format(new Date(nowMs()))) + '</span></div><div class="log"><ul>' +
    row('Masuk', d.masuk, d.late ? 'warn' : '', d.masuk ? (d.late ? 'Terlambat ' + d.lateMin + ' menit' : 'Tepat waktu') : '') + row('Mulai istirahat', d.ist, '', '') +
    row('Selesai istirahat', d.selesai, d.istStatus && d.istStatus !== 'Normal' ? 'warn' : '', d.selesai ? istTxt : '') +
    row('Pulang', d.pulang, d.auto ? 'warn' : '', d.pulang ? (d.auto ? 'Pulang Otomatis' : 'Selfie Tersimpan') : '') + '</ul></div></section>';
}
function areaBox() {
  const L1 = locInfo(), box = (out, ico, b, s) => '<div class="areabox' + (out ? ' out' : '') + '"><div class="ico">' + ico + '</div><div><b>' + b + '</b><small>' + s + '</small></div></div>';
  if (!A.toko.length) return box(1, svg('warn', 20), 'Belum ada toko aktif', 'Admin perlu mengaktifkan minimal satu toko.');
  if (X.gps.st === 'wait' && !X.pos) return box(0, '<span class="spin"></span>', 'Mengambil lokasi…', X.gps.prog ? 'Mencari sinyal yang lebih akurat (±' + X.gps.prog + ' m). Mohon tunggu.' + (X.gps.prog > 60 ? ' Dekati jendela atau tempat terbuka.' : '') : 'Mohon tunggu sebentar. Izinkan lokasi bila diminta.');
  if (X.gps.st === 'err' && !X.pos) return box(1, svg('warn', 20), 'Lokasi belum terbaca', esc(X.gps.msg)) + (X.gps.izin ? izinHtml('lokasi') : '');
  if (!L1) return box(0, svg('pin', 20), 'Lokasi belum diambil', 'Tekan Perbarui lokasi.');
  const out = !L1.inside;
  return box(out, svg(out ? 'warn' : 'checkc', 20), (out ? 'Di Luar Area · ' : 'Di Area · ') + esc(L1.st.n),
    Math.round(L1.dist) + ' m dari titik toko (batas ' + L1.st.r + ' m' + (!out && L1.tol > 0 && L1.dist > L1.st.r ? ', ditambah kelonggaran GPS lemah ' + Math.round(L1.tol) + ' m' : '') + ')' +
    (out ? (A.set.mode === 'tandai' ? '. Absen tetap bisa dan baris ditandai Di Luar Area.' : '. Absen ditolak di luar area toko.') : '') +
    (out && X.pos && X.pos.acc >= 30 && L1.dist - X.pos.acc <= L1.st.r ? ' Sinyal GPS masih kurang akurat (±' + Math.round(X.pos.acc) + ' m), posisi bisa meleset. Jika Anda sudah di toko, tekan Perbarui lokasi di tempat yang lebih terbuka.' : ''));
}
function gambar() {
  if (A.page !== 'absen' || !el || !el.isConnected || !A.tgl) return;
  lepasPeta(); if (CAM.host?.parentNode) CAM.host.parentNode.removeChild(CAM.host);
  const d = A.day, L1 = locInfo(), inside = L1 && L1.inside, pos = X.pos;
  let banner = '';
  if (!hariKerja()) banner = '<section class="card"><div class="note info">' + svg('info', 18) + '<span>Hari ini bukan hari kerja, jadi absen tidak dibuka.</span></div></section>';
  else if (A.libur && d.state === 'belum') banner = '<section class="card"><div class="note info">' + svg('cal', 18) + '<span><b>Hari ini Anda libur.</b> Tombol absen ditutup. Jika ini keliru, hubungi admin lalu tekan Perbarui.</span></div></section>';
  else if (A.tutup && d.state === 'belum') banner = '<section class="card"><div class="note err">' + svg('warn', 18) + '<span>Waktu absen hari ini sudah ditutup (lewat ' + esc(A.set.auto) + ').</span></div></section>';
  el.innerHTML = '<div id="btPromo">' + (X.promoHtml || PROMO_SK) + '</div><div class="cols"><div class="col">' +
    '<section class="card"><div class="hello"><div><div class="live"><span class="beacon"></span>WIB · Server aktif</div><h1>' + esc(S.user?.nama) + '</h1><p>Staff · ' + esc(fD.format(new Date(nowMs()))) + '</p>' + (merah(A.tgl) ? '<div class="hbhello">' + hbChip(A.tgl) + '</div>' : '') + '</div><div style="text-align:right">' + statePill() + '<div class="dim" style="font-size:13px;margin-top:6px">Masuk ' + esc(A.set.jamMasuk) + ' · toleransi ' + A.set.tol + ' menit</div></div></div>' +
    '<div class="steps" role="list" aria-label="Tahap hari ini">' + STEP.map((s, i) => '<span role="listitem" class="' + (i < stepIdx() ? 'done' : (i === stepIdx() ? 'now' : '')) + '">' + s + '</span>').join('') + '</div><div class="btnrow" style="margin-top:12px"><button class="btn sm" data-act="gk">' + svg('key', 15) + 'Ganti kode saya</button></div></section>' +
    banner + mskStaff() + wajibCard() +
    '<section class="card" id="mapcard"><div class="row"><h2>' + I('target', 18) + 'Posisi Anda</h2><span class="badge ' + (inside ? 'ok' : (L1 ? 'warn' : '')) + '"><span class="beacon"></span>' + (L1 ? (inside ? 'Di Area' : 'Di Luar Area') : 'Menunggu lokasi') + '</span></div>' +
    '<div class="mapbox"><div id="mapslot"></div>' + (pos ? '<div class="maptele mono"><span>LAT ' + pos.lat.toFixed(5) + ' · LNG ' + pos.lng.toFixed(5) + '</span><span>GPS ±' + Math.round(pos.acc) + ' m</span></div>' : '') + '</div>' + areaBox() +
    '<div class="btnrow"><button class="btn sm" data-act="relok"' + (X.gps.st === 'wait' ? ' disabled' : '') + '>' + svg('refresh', 15) + (X.gps.st === 'err' ? 'Coba lagi' : 'Perbarui lokasi') + '</button></div></section>' +
    '</div><div class="col">' + selfieCard() + breakCard() + kotakCoba() + buttons() + logCard() + '</div></div>';
  mountMap(); pasangMaskot();
  // kartu Bintang: tempatnya sudah disiapkan (bayangan / isi terakhir), jadi isi di bawahnya tidak terdorong saat kartu datang
  const bp = $('#btPromo'); import('../bintang/bintang.js').then(m => m.promo(bp, nav.go)).catch(() => {}).finally(() => {
    if (!bp.isConnected) return; if (bp.querySelector('.bt-promo:not(.skel *)')) X.promoHtml = bp.innerHTML; else if (!X.promoHtml) bp.hidden = true; });
  const cs = $('#camslot'); if (cs && X.cam.st === 'live' && !X.photo) cs.appendChild(camHost());
  const m = selfieMode();
  if (m && !X.photo && X.cam.st === 'idle') startCam();
  if ((!m || X.photo) && CAM.stream) stopCam();
  el.onclick = klik;
}
function klik(e) {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const k = b.dataset.act;
  if (k === 'izinulang') { location.reload(); return; }
  if (k === 'camulang') { X.cam = { st: 'idle', msg: '' }; gambar(); return; }
  if (k === 'photo') { if (X.photo && X.cam.st !== 'file') { X.photo = null; X.photoK = ''; X.photoWarn = ''; gambar(); } else ambilFoto(); }   // Ambil Ulang: kembali ke kamera berbingkai (bukan kamera bawaan HP)
  else if (k === 'cancelselfie') { X.selfieFor = null; X.photo = null; X.wtip = null; stopCam(); gambar(); }
  else if (k === 'relok') refreshPos();
  else if (k === 'gk') nav.kodeSheet?.();
  else if (k === 'kelibur') nav.go?.('libur');
  else doAbsen(k);
}
const scrollSelfie = () => $('#selfie')?.scrollIntoView({ behavior: 'smooth', block: 'center' });

/* ---------- kirim absen ---------- */
function sesiHabis() { setSesi(null, null); bukaInti('login'); }
// Kirim selfie ke penerima foto (Apps Script). Hasil disimpan per permintaan: kirim ulang tidak perlu foto ulang.
async function kirimFoto(k) {
  if (X.req.foto) return X.req.foto;
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 60000); let r;
  try {
    const res = await fetch(CONFIG.FOTO_URL, { method: 'POST', signal: ctl.signal, body: JSON.stringify({ tok: S.tok, req: X.req.id, aksi: k, foto: X.photo.split(',')[1], kecil: X.photoK || await fotoKecil(X.photo) }) });
    r = await res.json();
  } catch (e) { throw { kode: 'JARINGAN_FOTO', pesan: 'Selfie belum terkirim karena sinyal bermasalah. Tekan tombol absen lagi (foto tidak perlu diambil ulang).' }; }
  finally { clearTimeout(t); }
  if (!r?.ok) { if (r?.kode === 'SESI') sesiHabis(); throw { kode: r?.kode || 'FOTO', pesan: r?.pesan || 'Selfie belum tersimpan. Coba lagi.' }; }
  return (X.req.foto = r.data);
}
async function doAbsen(k) {
  if (X.busy) return;
  if (A.tutup && k === 'masuk' && A.day.state === 'belum') return toast('Absen masuk ditolak\nWaktu absen hari ini sudah ditutup (lewat ' + A.set.auto + ').', 'err');
  if (k === 'masuk' && A.set.buka && new Date(nowMs() + 252e5).toISOString().slice(11, 16) < A.set.buka) return toast('Absen masuk belum dibuka\nAbsen masuk baru bisa mulai pukul ' + A.set.buka + ' WIB.', 'info');   // jam buka diatur admin (Pengaturan)
  if (k === 'masuk' || k === 'pulang') {
    if (k === 'pulang' && X.selfieFor !== 'pulang') { X.selfieFor = 'pulang'; X.photo = null; gambar(); scrollSelfie(); return toast('Ambil selfie dulu\nFoto selfie diperlukan untuk absen pulang. Setelah itu tekan Absen Pulang lagi.', 'info'); }
    if (!X.photo) { toast('Selfie belum diambil\nAmbil foto selfie dulu, lalu tekan ' + (k === 'masuk' ? 'Absen Masuk' : 'Absen Pulang') + ' lagi.', 'err'); return scrollSelfie(); }
  }
  X.busy = k; X.busyMsg = 'Mengambil lokasi…'; gambar();
  if (!X.req || X.req.k !== k || X.req.photo !== X.photo) X.req = { k, id: uuid(), photo: X.photo };   // foto baru = permintaan baru
  let pos;
  try { pos = X.pos && Date.now() - X.pos.ts < 20000 && X.pos.acc <= 40 ? X.pos : await getPos(gpsProg); X.pos = pos; X.gps = { st: 'ok', msg: '' }; }
  catch (e) { X.busy = null; X.gps = { st: 'err', msg: e.pesan, izin: !!e.izin }; gambar(); toast('Lokasi belum terbaca\n' + e.pesan, 'err'); lapor('GPS: ' + e.pesan, k); return; }
  const p = { aksi: k, req: X.req.id, lat: pos.lat, lng: pos.lng, acc: pos.acc, dev: devId(), ns: pos.ns || 0, sebar: pos.sebar == null ? -1 : pos.sebar };
  try {
    if (k === 'masuk' || k === 'pulang') {
      X.busyMsg = 'Mencatat jam absen…'; gambar();
      await call('absen_mulai', { p_aksi: k, p_req: X.req.id, p_lat: pos.lat, p_lng: pos.lng });   // jam tekan = jam absen (kirim foto lama tidak membuat terlambat)
      X.busyMsg = 'Mengirim selfie…'; gambar();
      const f = await kirimFoto(k); p.foto = f.id; p.sig = f.sig; p.wajah = X.wajah === 'tanpa' ? 'tanpa' : 'ok';
    }
    X.busyMsg = 'Menyimpan…'; gambar();
    const r = await call('absen', { p });
    X.req = null; hasil(k, r);
  } catch (e) {
    if (!S.tok) return;
    if (e.kode === 'JARINGAN' || e.kode === 'SERVER') { lapor('Kirim absen ' + k + ' terputus (' + e.kode + ')', k); await cekSetelahGagal(k); }
    else {
      if (e.kode !== 'JARINGAN_FOTO' && e.kode !== 'FOTO_DRIVE') X.req = null;
      const judul = ['AREA', 'TUTUP', 'HARI', 'LIBUR'].includes(e.kode) ? (k === 'masuk' ? 'Absen masuk ditolak' : 'Absen ditolak') : JUDUL[k] + ' gagal';
      toast(judul + '\n' + e.pesan, 'err');
      if (e.kode === 'JARINGAN_FOTO') lapor('Kirim selfie gagal (sinyal)', k);
      if (['URUTAN', 'TUTUP', 'LIBUR'].includes(e.kode)) { try { await muat(); } catch (x) { /* abaikan */ } }
    }
  }
  X.busy = null; gambar();
  setTimeout(() => muatCoba().then(gambar), 1500);   // percobaan (berhasil/gagal) ikut tampil di kotak bukti
}
function hasil(k, r) {
  A.day = r.hariIni; X.over = false; A.lastLoad = Date.now();
  X.photo = null; if (k === 'pulang') X.selfieFor = null;
  if (r.duplikat) return toast('Sudah tercatat\n' + r.pesan, 'info');
  const tag = r.area === 'Di Luar Area' ? ' · Ditandai di luar area' : '';
  if (k === 'masuk') toast('Absen masuk berhasil\nPukul ' + hm(r.jam) + ' WIB · ' + (r.terlambat ? 'Terlambat ' + r.hariIni.lateMin + ' menit' : 'Tepat waktu') + ' · Selfie tersimpan' + tag, r.terlambat ? 'warn' : '');
  else if (k === 'istirahat') toast('Istirahat dimulai\nPukul ' + hm(r.jam) + ' WIB · Batas istirahat ' + A.set.batas + ' menit' + tag);
  else if (k === 'selesai') toast('Selesai istirahat\nPukul ' + hm(r.jam) + ' WIB · ' + r.istMenit + ' menit · ' + (r.istStatus === 'Normal' ? 'Normal' : 'Melebihi batas') + tag, r.istStatus === 'Normal' ? '' : 'warn');
  else toast('Absen pulang berhasil\nPukul ' + hm(r.jam) + ' WIB · Selfie tersimpan' + tag);
}
async function cekSetelahGagal(k) {
  try {
    await muat();
    const st = A.day, ada = { masuk: st.state !== 'belum', istirahat: !!st.ist, selesai: !!st.selesai, pulang: st.state === 'pulang' }[k];
    if (ada) { X.req = null; X.photo = null; if (k === 'pulang') X.selfieFor = null; toast('Sudah tercatat\n' + JUDUL[k] + ' ternyata sudah tersimpan di server.', 'info'); }
    else toast('Belum tersimpan\nKoneksi sempat terputus. Tekan tombolnya sekali lagi.', 'err');
  } catch (e) { toast('Status belum pasti\nKoneksi masih terputus. Tunggu sinyal pulih, lalu tekan Perbarui untuk memeriksa.', 'warn'); }
}
