// FITUR KERANGKA APLIKASI (setelah masuk) · tampilan sama dengan aplikasi lama: header, jam WIB, menu, keluar, ganti kode.
// Tiap menu = jalur sendiri di fitur/<menu>/, dimuat saat pertama dibuka. Menu yang belum dipindah menampilkan catatan.
import { S, call, setSesi, buka, toast as toastInti } from '../../js/inti.js';
import { $, $$, esc, svg, I, LOGO, A, nowMs, wib, toast, dlg, closeDlg, sibuk, openSheet, closeSheet, pasangJarum } from '../../js/ui.js';
import { CONFIG } from '../../js/config.js';

const PAGES = { bintang: { t: 'Bintang Kehadiran', ic: 'star', l: 'Bintang' }, absen: { t: 'Beranda Absen', ic: 'pin', l: 'Absen' }, riwayat: { t: 'Riwayat Presensi', ic: 'history', l: 'Riwayat' },
  rekap: { t: 'Rekap Admin', ic: 'users', l: 'Rekap' }, pengaturan: { t: 'Pengaturan Sistem', ic: 'sliders', l: 'Pengaturan' }, libur: { t: 'Jadwal Libur', ic: 'cal', l: 'Jadwal Libur' },
  gaji: { t: 'Penggajian', ic: 'sheet', l: 'Gaji' }, gajisaya: { t: 'Gaji Saya', ic: 'user', l: 'Gaji Saya' } };
const JALUR = { absen: '../absen/absen.js', rekap: '../rekap/rekap.js', riwayat: '../riwayat/riwayat.js', libur: '../libur/libur.js', bintang: '../bintang/bintang.js', gaji: '../gaji/gaji.js', gajisaya: '../gaji/gajisaya.js', pengaturan: '../pengaturan/pengaturan.js' };   // menu yang sudah pindah ke versi baru
const mod = {};
let jam = null, obs = null;

export function tampil(el, opsi) {
  const u = S.user || {}, admin = u.peran === 'admin', keys = admin ? ['rekap', 'riwayat', 'libur', 'gaji', 'pengaturan'] : ['absen', 'bintang', 'riwayat', 'libur', 'gajisaya'];
  el.className = 'app';
  el.innerHTML = `<div id="app">
  <header class="topbar"><div class="tb-l">${LOGO}<div class="tb-t"><b>Absen Vijaya</b><small id="tbSub">Beranda Absen</small></div></div>
    <div class="tb-r"><div class="clock" title="Waktu server (WIB)">${I('clock', 15)}<span id="clk">--:--:--</span><em>WIB</em></div>
      <div class="me"><div class="avatar" aria-hidden="true">${esc(String(u.nama || '').split(' ').map(w => w.charAt(0)).slice(0, 2).join('').toUpperCase())}</div><div class="metxt"><b>${esc(u.nama)}</b><small>${admin ? 'Admin' : 'Staff'}</small></div></div>
      <button class="refreshbtn" id="refreshBtn" type="button" aria-label="Perbarui halaman" title="Perbarui halaman">${I('refresh', 26)}<span class="rl">Perbarui</span></button>
      <button class="iconbtn" id="logoutBtn" aria-label="Keluar">${I('logout', 20)}</button></div></header>
  <div class="whoami">${I('user', 18)}<span>Masuk sebagai</span><b>${esc(u.nama)}</b><span class="badge teal">${admin ? 'Admin' : 'Staff'}</span></div>
  <nav class="nav" aria-label="Menu utama"><div class="nav-in" id="navin"><div class="side-brand">${LOGO}<span>Absen Vijaya</span></div>${keys.map(k =>
    `<a href="#${k}" data-go="${k}">${I(PAGES[k].ic, 24)}<span>${PAGES[k].l}</span></a>`).join('')}</div></nav>
  <div class="content" id="content">${keys.map(k => `<section class="page" id="p-${k}" hidden></section>`).join('')}<p class="cap" style="text-align:center;opacity:.6;margin:20px 0 6px">Absen Vijaya versi ${esc(CONFIG.VERSI)}</p></div></div>
  <div id="sheetwrap" hidden><div id="sheet" role="dialog" aria-modal="true"></div></div>
  <div id="dlgwrap" hidden><div id="dlg" role="dialog" aria-modal="true"></div></div>
  <div id="atoast" role="status" aria-live="polite"></div>`;
  pasangJarum(el);
  obs?.disconnect(); obs = new MutationObserver(() => pasangJarum(el)); obs.observe(el, { childList: true, subtree: true });
  $('#navin').onclick = e => { const a = e.target.closest('[data-go]'); if (!a || e.ctrlKey || e.metaKey) return; e.preventDefault(); go(a.dataset.go); };
  $('#refreshBtn').onclick = perbarui;
  $('#logoutBtn').onclick = keluar;
  $('#sheetwrap').onclick = e => { if (e.target.id === 'sheetwrap') closeSheet(); };
  clearInterval(jam); jam = setInterval(() => { const c = $('#clk'); if (!c) { clearInterval(jam); mod[A.page]?.tutup?.(); A.page = ''; return; } /* sudah keluar (mis. sesi habis) */ c.textContent = wib(nowMs()); mod[A.page]?.tik?.(); }, 1000);
  const awal = location.hash.slice(1);
  go(keys.includes(awal) ? awal : keys[0]);
  // Sapaan setelah masuk (sama dengan aplikasi lama)
  if (opsi && opsi.sambut != null) dlg({ kind: 'ok', title: 'Selamat datang di Absen Vijaya, ' + (u.nama || '') + '.', text: opsi.sambut || 'Selamat bekerja.', auto: opsi.sambut ? 3800 : 2300 });
  // Siapkan kode menu lain di belakang layar, supaya saat pindah menu bayangan loading langsung tampil (tidak putih kosong).
  setTimeout(() => keys.forEach(k => { if (JALUR[k] && !mod[k]) import(JALUR[k]).then(m => (mod[k] ||= m)).catch(() => {}); }), 1500);
}

async function go(p) {
  if (A.page && A.page !== p) mod[A.page]?.tutup?.();
  A.page = p;
  $$('#navin a').forEach(a => a.dataset.go === p ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  $$('#content .page').forEach(s => (s.hidden = s.id !== 'p-' + p));
  $('#tbSub').textContent = PAGES[p].t; history.replaceState(null, '', '#' + p); scrollTo(0, 0);
  const el = $('#p-' + p);
  if (!mod[p] && JALUR[p] && !el.innerHTML) {   // cadangan bila kode menu belum siap (sinyal lambat): bayangan berdenyut, bukan layar putih
    const sk = (w, h) => `<span class="gsk" style="display:block;width:${w};height:${h}px;border-radius:10px"></span>`;
    el.innerHTML = '<span class="sr">Memuat…</span>' + [0, 1, 2].map(() => `<section class="card stack" aria-hidden="true">${sk('45%', 20)}${sk('100%', 44)}${sk('80%', 16)}${sk('100%', 44)}</section>`).join('');
  }
  if (!JALUR[p]) { el.innerHTML = `<section class="card"><div class="note info">${svg('info', 18)}<span><b>Menu ${esc(PAGES[p].l)} sedang dipindahkan ke aplikasi baru.</b> Sementara, pakai aplikasi lama untuk menu ini.</span></div></section>`; return; }
  try { mod[p] ||= await import(JALUR[p]); }
  catch (e) { el.innerHTML = `<section class="card"><div class="note err">${svg('warn', 18)}<span>Menu gagal dimuat. Periksa sinyal lalu tekan Perbarui.</span></div></section>`; delete mod[p]; return; }
  if (A.page === p) mod[p].buka(el, { go, kodeSheet });
}

let refreshing = false;
async function perbarui() {
  const b = $('#refreshBtn'); if (refreshing) return;
  if (mod[A.page]?.sibuk?.()) return toast('Tunggu sebentar\nSedang memproses absen.', 'warn');
  refreshing = true; b.classList.add('busy'); b.disabled = true;
  try { if (mod[A.page]?.perbarui) await mod[A.page].perbarui(); else await go(A.page); toast('Halaman diperbarui'); }
  catch (e) { if (S.tok) toast('Belum bisa diperbarui\n' + (e.pesan || 'Periksa sinyal lalu coba lagi.'), 'err'); }
  finally { refreshing = false; b.classList.remove('busy'); b.disabled = false; }
}

function keluar() {
  const nm = S.user?.nama || '';
  dlg({ kind: 'ask', title: 'Apakah Anda yakin ingin keluar?', text: 'Anda perlu masuk lagi untuk absen.', btns: [{ t: 'Batal' }, { t: 'Ya, keluar', primary: true, fn: async () => {
    mod[A.page]?.tutup?.(); try { await call('keluar'); } catch (e) { /* tetap keluar di HP ini */ }
    setSesi(null, null); clearInterval(jam); obs?.disconnect(); A.page = ''; closeDlg(); await buka('login');
    toastInti('Sampai jumpa, ' + nm + '.\nAnda sudah keluar dari Absen Vijaya.');
  } }] });
}

// Ganti kode (sama dengan kodeSheet aplikasi lama)
function kodeSheet() {
  openSheet('<h3>' + svg('key', 22) + 'Ganti kode saya</h3><p>Isi kode lama, lalu pilih kode baru 6 angka yang mudah Anda ingat.</p>' +
    ['gkOld:Kode lama', 'gkNew:Kode baru (6 angka)', 'gkRep:Ulangi kode baru'].map(x => { const [id, l] = x.split(':'); return `<div class="fld"><label for="${id}">${l}</label><input id="${id}" type="password" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"></div>`; }).join('') +
    '<p id="gkMsg" class="lmsg err" style="text-align:left;min-height:18px"></p><div class="btnrow"><button class="btn flex1" id="gkNo">Batal</button><button class="btn primary flex1" id="gkOk">Simpan</button></div>');
  ['gkOld', 'gkNew', 'gkRep'].forEach(id => $('#' + id).addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); $('#gkMsg').textContent = ''; }));
  $('#gkNo').onclick = closeSheet;
  $('#gkOk').onclick = async function () {
    const a = $('#gkOld').value, b = $('#gkNew').value, c = $('#gkRep').value, m = $('#gkMsg');
    if (a.length !== 6) return (m.textContent = 'Isi kode lama (6 angka).');
    if (b.length !== 6) return (m.textContent = 'Kode baru harus tepat 6 angka.');
    if (b === a) return (m.textContent = 'Kode baru harus berbeda dari kode lama.');
    if (c !== b) return (m.textContent = 'Kedua isian kode baru tidak sama.');
    const balik = sibuk(this, 'Menyimpan…'); m.textContent = '';
    try { await call('ganti_pin', { p_lama: a, p_baru: b }); closeSheet(); dlg({ kind: 'ok', title: 'Kode berhasil diganti', text: 'Gunakan kode baru saat masuk berikutnya.', btns: [{ t: 'Tutup', primary: true }] }); }
    catch (e) { if (!S.tok) return; balik(); m.textContent = e.pesan || 'Kode belum tersimpan. Coba lagi.'; }
  };
}
