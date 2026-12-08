// FITUR PENGATURAN · Kelola Staff (tambah, reset PIN, ubah nama, aktif/nonaktif, buka kunci). Server: staf_atur (10_pengaturan.sql).
import { S, call, setSesi, buka } from '../../js/inti.js';
import { $, esc, svg, I, wib, toast, dlg, sibuk, openSheet, closeSheet } from '../../js/ui.js';
import { P, ambil, gambarUlang } from './pengaturan.js';

function baris(s, i) {
  const ini = s.n.split(' ').map(w => w.charAt(0)).join('').slice(0, 2), adm = s.peran === 'admin', diri = s.u === S.user?.u;
  return `<div class="staffrow${s.aktif ? '' : ' off'}"><div class="who"><div class="ini" style="width:38px;height:38px">${esc(ini)}</div><div style="min-width:0"><b>${esc(s.n)}</b><small>${adm ? 'Admin' : 'Staff'} · ${esc(s.u)}${s.wajib ? ' · wajib ganti kode' : ''}</small>` +
    (s.kunci ? `<small class="kunci">${svg('lock', 13)}Terkunci sampai ${esc(wib(s.kunci).slice(0, 5))} WIB</small>${diri ? '' : `<button class="btn sm unl" type="button" data-unl="${i}">${svg('key', 15)}Buka kunci</button>`}` : '') +
    `</div></div><div class="ac"><button class="pencil" data-edp="${i}" aria-label="Ubah nama ${esc(s.n)}" title="Ubah nama">${svg('pencil', 20)}</button>` +
    (s.aktif && !adm ? `<button class="btn sm" data-rst="${i}">${svg('key', 15)}Reset PIN</button>` : '') + (adm ? '' : `<button class="sw" role="switch" aria-checked="${s.aktif}" aria-label="Staff aktif" data-stf="${i}"></button>`) + '</div></div>';
}
export function staffKartu(d) {
  const list = d.showAll ? d.staff : d.staff.slice(0, 6);
  return `<section class="card stack"><div class="row"><div><h2>${I('users', 18)}Kelola Staff</h2><div class="dim" style="font-size:14px;margin-top:3px">Staff yang berhenti dinonaktifkan, riwayat tetap utuh.</div></div><button class="btn primary sm" data-addstaff="1">${svg('plus', 16)}Tambah</button></div>` +
    `<div class="stack" style="gap:8px">${list.map(s => baris(s, d.staff.indexOf(s))).join('')}</div>` +
    (d.staff.length > 6 ? `<div class="row"><span class="dim" style="font-size:14px">Menampilkan ${list.length} dari ${d.staff.length} akun</span><button class="link" data-allstaff="1">${d.showAll ? 'Ringkas' : 'Lihat semua'}${svg('chev', 14)}</button></div>` : '') + '</section>';
}
// Ambil ulang daftar staf tanpa membuang perubahan toko/jam yang belum disimpan.
async function segarkan() { const d = P.d, set = d.set, toko = d.toko, kotor = d.dirty; await ambil(); if (kotor) Object.assign(P.d, { set, toko, dirty: true }); gambarUlang(); }

export function klikStaf(t) {
  const ds = t.dataset, s = P.d.staff[+(ds.unl ?? ds.rst ?? ds.edp ?? ds.stf)];
  if (ds.allstaff) { P.d.showAll = !P.d.showAll; gambarUlang(); }
  else if (ds.addstaff) tambah();
  else if (ds.unl != null) dlg({ kind: 'ask', title: 'Buka kunci akun ' + s.n + '?', text: 'Akun ini terkunci karena salah kode 3 kali. Setelah dibuka, ' + s.n + ' bisa langsung masuk dengan kode yang sama.',
    btns: [{ t: 'Batal' }, { t: 'Ya, buka kunci', primary: true, fn: async () => { try { await call('staf_atur', { p: { aksi: 'buka', u: s.u } }); await segarkan(); toast('Kunci dibuka\n' + s.n + ' bisa masuk lagi dengan kode yang sama.'); } catch (e) { if (S.tok) toast('Kunci belum dibuka\n' + (e.pesan || 'Coba lagi.'), 'err'); } } }] });
  else if (ds.stf != null) aktif(t, s);
  else if (ds.rst != null) reset(s);
  else if (ds.edp != null) ubahNama(s);
  else return false;
  return true;
}
async function aktif(sw, s) {
  if (sw.disabled) return; const mau = !s.aktif; sw.setAttribute('aria-checked', mau); sw.disabled = true; sw.style.opacity = '.6';   // langsung pindah, server menyusul
  try { await call('staf_atur', { p: { aksi: 'aktif', u: s.u, aktif: mau } }); await segarkan(); toast(mau ? 'Staff diaktifkan kembali\n' + s.n + ' bisa masuk lagi.' : 'Staff dinonaktifkan\n' + s.n + '. Riwayatnya tetap tersimpan.', mau ? '' : 'info'); }
  catch (e) { sw.setAttribute('aria-checked', !mau); if (S.tok) toast('Perubahan belum tersimpan\n' + (e.pesan || 'Coba lagi.'), 'err'); }
  finally { if (document.body.contains(sw)) { sw.disabled = false; sw.style.opacity = ''; } }
}
function pinIsian(id) { $('#' + id).addEventListener('input', function () { this.value = this.value.replace(/\D/g, '').slice(0, 6); }); }
function reset(s) {
  openSheet(`<h3>${svg('key', 22)}Reset PIN</h3><p>Atur PIN sementara untuk <b style="color:var(--fg)">${esc(s.n)}</b>. Saat login berikutnya, staff wajib menggantinya sendiri.</p>` +
    '<div class="fld"><label for="rstPin">PIN sementara (6 angka)</label><input id="rstPin" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="••••••"></div><p id="rstMsg" class="lmsg err" style="text-align:left;min-height:18px"></p>' +
    '<div class="btnrow"><button class="btn flex1" id="rstNo">Batal</button><button class="btn primary flex1" id="rstOk">Simpan</button></div>');
  pinIsian('rstPin'); $('#rstNo').onclick = closeSheet;
  $('#rstOk').onclick = async function () {
    const v = $('#rstPin').value; if (v.length !== 6) return ($('#rstMsg').textContent = 'Isi tepat 6 angka.');
    const balik = sibuk(this, 'Menyimpan…');
    try { await call('staf_atur', { p: { aksi: 'reset', u: s.u, pin: v } }); closeSheet(); await segarkan(); toast('Kode sementara tersimpan\n' + s.n + ' wajib menggantinya saat login berikutnya.'); }
    catch (e) { balik(); $('#rstMsg').textContent = e.pesan || 'Belum tersimpan. Coba lagi.'; }
  };
}
function ubahNama(s) {
  const adm = s.peran === 'admin', diri = s.u === S.user?.u;
  const hint = adm ? (diri ? 'Jika nama pengguna diganti, Anda akan keluar lalu masuk lagi memakai nama pengguna baru dengan kode yang sama. ' : 'Jika nama pengguna diganti, orang itu harus masuk lagi memakai nama baru. ') : 'Nama pengguna staff dikunci agar riwayat absennya tidak putus. ';
  openSheet(`<h3>${svg('pencil', 22)}Ubah nama</h3><div class="fld"><label for="epN">Nama tampilan</label><input id="epN" autocomplete="off" maxlength="60"></div>` +
    `<div class="fld"><label for="epU">Nama pengguna (untuk masuk)</label><input id="epU" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="24"${adm ? '' : ' disabled'}></div>` +
    `<p class="cap" style="margin:0 0 6px">${hint}Riwayat absen yang lama tetap memakai nama lama.</p><p id="epMsg" class="lmsg err" style="text-align:left;min-height:18px"></p>` +
    '<div class="btnrow"><button class="btn flex1" id="epNo">Batal</button><button class="btn primary flex1" id="epOk">Simpan</button></div>');
  $('#epN').value = s.n; $('#epU').value = s.u; $('#epNo').onclick = closeSheet;
  $('#epOk').onclick = async function () {
    const n = $('#epN').value.trim(), u = $('#epU').value.trim().toLowerCase(), m = $('#epMsg');
    if (n.length < 2) return (m.textContent = 'Nama minimal 2 huruf.');
    if (!/^[a-z0-9._]{3,24}$/.test(u)) return (m.textContent = 'Nama pengguna: huruf kecil, angka, titik, atau garis bawah, 3 sampai 24 karakter, tanpa spasi.');
    if (n === s.n && u === s.u) return closeSheet();
    const balik = sibuk(this, 'Menyimpan…');
    try {
      const r = await call('staf_atur', { p: { aksi: 'profil', u: s.u, nama: n, baru: u } }); closeSheet();
      if (r.keluar) { setSesi(null, null); await buka('login'); return toast('Nama pengguna diganti\nMasuk lagi dengan "' + r.username + '" dan kode yang sama.'); }
      if (diri) S.user.nama = r.nama;
      await segarkan(); toast('Nama diperbarui\n' + r.nama);
    } catch (e) { if (S.tok) { balik(); m.textContent = e.pesan || 'Belum tersimpan. Coba lagi.'; } }
  };
}
function tambah() {
  openSheet(`<h3>${svg('plus', 22)}Tambah Staff</h3><div class="fld"><label for="nN">Nama lengkap</label><input id="nN" autocomplete="off" maxlength="60"></div><div class="fld"><label for="nU">Nama pengguna</label><input id="nU" autocomplete="off" autocapitalize="none" maxlength="24"></div>` +
    '<div class="fld"><label for="nP">PIN sementara (6 angka)</label><input id="nP" inputmode="numeric" maxlength="6" autocomplete="off"></div><p id="nMsg" class="lmsg err" style="text-align:left;min-height:18px"></p>' +
    '<div class="btnrow"><button class="btn flex1" id="nNo">Batal</button><button class="btn primary flex1" id="nOk">Tambah</button></div>');
  pinIsian('nP'); $('#nNo').onclick = closeSheet;
  $('#nOk').onclick = async function () {
    const n = $('#nN').value.trim(), u = $('#nU').value.trim().toLowerCase().replace(/\s+/g, ''), p = $('#nP').value, m = $('#nMsg');
    if (!n || !u) return (m.textContent = 'Nama dan nama pengguna wajib diisi.');
    if (p.length !== 6) return (m.textContent = 'PIN sementara harus 6 angka.');
    const balik = sibuk(this, 'Menyimpan…');
    try { await call('staf_atur', { p: { aksi: 'tambah', nama: n, u, pin: p } }); closeSheet(); P.d.showAll = true; await segarkan(); toast('Staff berhasil ditambahkan\n' + n + ' wajib mengganti kode saat login pertama.'); }
    catch (e) { balik(); m.textContent = e.pesan || 'Belum tersimpan. Coba lagi.'; }
  };
}
