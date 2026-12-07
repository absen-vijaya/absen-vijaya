// FITUR GAJI · Simpan di belakang layar (antrean "Sedang disimpan") + isian rupiah + lembar isian. Disalin dari JS_Gaji lama.
// Isian satu staf dikirim BERURUTAN; staf lain jalan sendiri. Angka tidak dihitung di HP: setelah semua antrean diam, data dimuat ulang dari server.
// Gagal = isian tetap ada, merah + alasan + Coba lagi (reqId sama, jadi tidak tercatat dobel).
import { S } from '../../js/inti.js';
import { $, esc, svg, toast, dlg, sibuk, openSheet, closeSheet } from '../../js/ui.js';
import { pgRp, pgOk } from './kartu.js';

export const PG_MAKS = 100000000;
export const Q = { list: [], jalan: {}, nomor: 0, segar: false, gambar: () => {}, muatUlang: () => {} };   // gambar & muatUlang diisi gaji.js

export function pgCekAngka(v, min, maks, lab) {
  const t = String(v == null ? '' : v).replace(/[^\d-]/g, '');
  if (t === '' || t === '-') throw { pesan: lab + ' wajib diisi dengan angka.' };
  const n = Number(t);
  if (!isFinite(n) || Math.floor(n) !== n || n < min || n > maks) throw { pesan: lab + ' harus antara ' + pgRp(min) + ' dan ' + pgRp(maks) + '.' };
  return n;
}
export function antre(j) { j.id = 'q' + (++Q.nomor); j.st = 'antre'; j.pesan = ''; Q.list.push(j); Q.gambar(); jalan(j.u); }
export const antreAda = (u, k) => Q.list.some(j => j.u === u && j.k === k);
export function antreHtml(u, k) { const a = Q.list.filter(j => j.u === u && j.k === k); return a.length ? '<section class="gsec gq noprint">' + a.map(baris).join('') + '</section>' : ''; }
export function antreKbHtml() {   /* tab Kasbon: isian kasbon yang sedang disimpan, di paling atas */
  const a = Q.list.filter(j => j.kb && !j.k); if (!a.length) return '';
  return '<section class="gsec gq noprint" style="margin-bottom:10px"><h5>Sedang disimpan</h5>' + a.map(baris).join('') + '<p class="gq-cat">Daftar kasbon di bawah diperbarui otomatis setelah tersimpan.</p></section>';
}
function baris(j) {
  const gagal = j.st === 'gagal';
  return '<div class="gline gq-' + j.st + '"><span>' + (gagal ? '' : '<i class="gq-putar" aria-hidden="true"></i>') + esc(j.label) +
    '<small>' + (gagal ? 'Gagal disimpan: ' + esc(j.pesan) : j.st === 'kirim' ? 'Menyimpan…' : 'Menunggu giliran…') + '</small>' +
    (gagal ? '<span class="gq-btn"><button class="gmini" data-gqulang="' + j.id + '">Coba lagi</button><button class="gmini" data-gqbuang="' + j.id + '">Buang</button></span>' : '') +
    '</span><b>' + (j.n == null ? '' : j.tanda + pgRp(j.n)) + '</b></div>';
}
async function jalan(u) {
  if (Q.jalan[u]) return; Q.jalan[u] = true;
  try {
    for (;;) {
      const j = Q.list.filter(x => x.u === u && x.st === 'antre')[0]; if (!j) break;
      j.st = 'kirim'; Q.gambar();
      try { await j.jalan(); Q.list = Q.list.filter(x => x !== j); Q.segar = true; }
      catch (e) {
        j.st = 'gagal'; j.pesan = !S.tok ? 'Sesi login berakhir. Login lagi, lalu tekan Coba lagi.' : ((e && e.pesan) || 'Koneksi terputus.');
        if (S.tok) toast('Gagal disimpan\n' + j.label + (j.n == null ? '' : ' (' + pgRp(j.n) + ')') + ': ' + j.pesan + ' Tekan Coba lagi di ' + (j.kb && !j.k ? 'menu Kasbon.' : 'kartu staff.'), 'err');
      }
      Q.gambar();
    }
  } finally { Q.jalan[u] = false; }
  segar();
}
function segar() {   /* muat ulang angka dari server hanya saat SEMUA antrean diam, supaya tidak tampil dobel */
  const sibukAda = Q.list.some(x => x.st !== 'gagal') || Object.keys(Q.jalan).some(k => Q.jalan[k]);
  if (sibukAda || !Q.segar) return;
  Q.segar = false; Q.muatUlang();
}
export function antreUlang(id) { const j = Q.list.find(x => x.id === id); if (!j || j.st !== 'gagal') return; j.st = 'antre'; j.pesan = ''; Q.gambar(); jalan(j.u); }
export function antreBuang(id) {
  const j = Q.list.find(x => x.id === id); if (!j) return;
  dlg({ kind: 'ask', title: 'Buang isian ini?', text: j.label + (j.n == null ? '' : ' (' + pgRp(j.n) + ')') + ' belum tersimpan dan akan dibuang.', btns: [{ t: 'Batal' }, { t: 'Ya, buang', primary: true, fn: () => {
    Q.list = Q.list.filter(x => x !== j); Q.gambar(); Q.segar = true; segar();
  } }] });
}
addEventListener('beforeunload', e => { if (Q.list.length) { e.preventDefault(); e.returnValue = 'Masih ada isian gaji yang belum tersimpan.'; return e.returnValue; } });

/* Lembar isian: fn mengembalikan teks berhasil, atau false bila sudah masuk antrean (lembar langsung tertutup) */
export function pgSheet(judul, isi, label, fn) {
  openSheet('<h3>' + svg('plus', 22) + esc(judul) + '</h3>' + isi + '<p id="gMsg" class="lmsg err" style="text-align:left;min-height:18px"></p><div class="btnrow"><button class="btn flex1" id="gNo">Batal</button><button class="btn primary flex1" id="gOk">' + esc(label) + '</button></div>');
  $('#gNo').onclick = closeSheet;
  $('#gOk').onclick = async function () {
    if (this.disabled) return; const lepas = sibuk(this, 'Menyimpan…'); $('#gMsg').textContent = '';
    try { const r = await fn(); closeSheet(); if (r !== false) pgOk(r || 'Tersimpan'); } catch (e) { lepas(); $('#gMsg').textContent = (e && e.pesan) || 'Belum tersimpan. Coba lagi.'; }
  };
}
const rapi = (v, ng) => ng + v.replace(/\D/g, '').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export function pgUang(id, minus) {
  const el = $('#' + id);
  /* HP: langsung keypad angka. type tel dipakai karena dihormati semua HP */
  el.type = 'tel'; el.setAttribute('inputmode', 'numeric'); el.setAttribute('pattern', '[0-9]*'); el.setAttribute('enterkeyhint', 'done');
  el.addEventListener('input', function () { this.value = rapi(this.value, minus && this.value.trim().charAt(0) === '-' ? '-' : ''); });
  /* diketuk = langsung kosong, tinggal ketik angka baru; ditinggal tanpa diisi = angka lama kembali */
  el.addEventListener('focus', function () { if (this._lewati) { this._lewati = false; return; } this._lama = this.value; this.value = ''; this.dispatchEvent(new Event('input')); });
  el.addEventListener('blur', function () { if (this.value.replace(/[^\d]/g, '') === '' && this._lama) { this.value = this._lama; this.dispatchEvent(new Event('input')); } });
  el.addEventListener('wheel', e => e.preventDefault(), { passive: false });
  if (minus) {   /* keypad angka tidak punya tanda minus: tombol kecil untuk membalik tanda */
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.style.marginTop = '6px';
    const label = () => { b.textContent = el.value.charAt(0) === '-' ? 'Jadikan tambah (+)' : 'Jadikan kurang (−)'; }; label();
    b.onclick = () => { el.value = rapi(el.value, el.value.charAt(0) === '-' ? '' : '-'); label(); el._lewati = true; el.focus(); };
    el.addEventListener('input', label); el.parentNode.appendChild(b);
  }
}
export const pgVal = id => $('#' + id).value.replace(/[^\d-]/g, '');
export const pgFld = (id, lab, extra) => '<div class="fld"><label for="' + id + '">' + lab + '</label><input id="' + id + '" autocomplete="off" ' + (extra || '') + '></div>';
