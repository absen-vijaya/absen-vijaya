// FITUR GAJI (admin) · tab PERIODE, KASBON, STAFF & TARIF. Tampilan & aturan sama dengan JS_Gaji lama.
// Data: gaji_data (sekali ambil untuk ketiga tab). Ubah: gaji_ubah {aksi,...}. Arsipkan periode menyusul di tahap arsip.
import { call } from '../../js/inti.js';
import { $, esc, I, svg, uuid, ymdWib, nowMs, dlg, toast, sibuk, openSheet, closeSheet } from '../../js/ui.js';
import { hbButuh } from '../../js/hb.js';
import { susun } from './hitung.js';
import { pgRp, pgTgl1, pgTglPanjang, pgRentang, pgOk, pgGagal, pgErr, pgKartu, pgNav, pgSkKartu, skel, fakeNav, pgCetak } from './kartu.js';
import { Q, PG_MAKS, pgCekAngka, antre, antreAda, antreHtml, antreKbHtml, antreUlang, antreBuang, pgSheet, pgUang, pgVal, pgFld } from './antre.js';

const PG = { cache: {}, data: null, err: '', seq: 0, tab: 'periode', dbonus: null };
let el = null;
const ubah = (aksi, d) => call('gaji_ubah', { p: Object.assign({ aksi }, d) });
const hariIni = () => ymdWib(nowMs());
Q.gambar = () => { if (el && !el.hidden && PG.data) gambar(); };
Q.muatUlang = () => muat(PG.data ? PG.data.k : '');

export function buka(e) {
  el = e;
  if (!el._pg) { el._pg = 1; el.addEventListener('click', klik); el.addEventListener('change', ev => { if (ev.target.id === 'gBulan') pindah(ev.target.value); }); }
  gambar(); muat(PG.data ? PG.data.k : '');
}
export async function perbarui() { if (!(await muat(PG.data ? PG.data.k : ''))) throw {}; }

async function muat(k) {
  const q = ++PG.seq;
  try { const d = susun(await call('gaji_data', { p_k: k || '' }), true); if (q !== PG.seq) return true; PG.data = d; PG.err = ''; PG.cache[d.k] = d; }
  catch (e) { if (q !== PG.seq) return false; PG.err = e.pesan || 'Penggajian belum bisa dimuat.'; gambar(); return false; }
  gambar(); return true;
}
function pindah(k) { const c = PG.cache[k]; PG.data = c || null; PG.err = ''; gambar(); if (c) $('.gjudul', el)?.classList.add('gsegar'); muat(k); }

/* ---------- tampilan ---------- */
function gambar() {
  if (!el) return;
  const tabs = [['periode', 'PERIODE'], ['kasbon', 'KASBON'], ['tarif', 'STAFF & TARIF']];
  const body = !PG.data ? (PG.err ? pgErr(PG.err, 'data-gretry') : loading(PG.tab)) : PG.tab === 'kasbon' ? antreKbHtml() + kasbonIsi(PG.data.kb) : PG.tab === 'tarif' ? tarifIsi(PG.data.tr) : periodeHtml();
  el.innerHTML = '<h1 class="gh1">Penggajian</h1><div class="tabs2" role="tablist">' + tabs.map(t => '<button type="button" role="tab" data-gtab="' + t[0] + '" aria-selected="' + (PG.tab === t[0]) + '">' + t[1] + '</button>').join('') + '</div><div class="gbody">' + body + '</div>';
}
function loading(jenis) {
  const k = hariIni(), kb = i => ({ u: 'x' + i, n: 'Memuat staff', status: 'Berjalan', sisa: 1000000, daftar: [{ id: 'x' + i, tgl: k, nominal: 1000000, sisa: 1000000, catatan: '', lunas: false }] });
  const tr = i => ({ u: 'x' + i, n: 'Memuat staff', aktif: true, sekarang: 100000, tarif: [{ berlaku: k, nominal: 100000 }] });
  if (jenis === 'kasbon') return skel(kasbonIsi({ daftar: [kb(1), kb(2)] }));
  if (jenis === 'tarif') return skel(tarifIsi({ daftar: [tr(1), tr(2), tr(3)] }));
  return skel(pgNav(fakeNav(k), true) + '<div class="grow2"><button class="btn sm primary">Tandai sudah dibayar</button><button class="btn sm">' + I('sheet', 16) + ' Cetak</button></div>') +
    '<div class="gkartus">' + [1, 2, 3].map(() => pgSkKartu({ admin: true, bisa: true, k })).join('') + '</div>';
}
function periodeHtml() {
  const d = PG.data; hbButuh([d.mulai, d.k]);
  const rg = pgRentang(d.k);
  return pgNav(d, true) + '<div class="grow2">' + (d.dibayar ? '<button class="btn sm" data-gbayar="0">Batalkan tanda dibayar</button>' : '<button class="btn sm primary" data-gbayar="1">Tandai sudah dibayar</button>') +
    '<button class="btn sm" data-gcetak="1">' + I('sheet', 16) + ' Cetak</button></div>' +
    (d.kartu.length ? '<div class="gkartus">' + d.kartu.map(c => pgKartu(c, { admin: true, bisa: true, rentang: rg, k: d.k, antreHtml, antreAda })).join('') + '</div>' : '<div class="empty">Belum ada kartu gaji di periode ini.</div>');
}
function kasbonIsi(L) {
  const top = '<div class="row"><b>Kasbon staff</b><button class="btn sm primary" data-gkbbaru="1">+ Kasbon baru</button></div>';
  if (!L.daftar.length) return top + '<div class="empty">Belum ada kasbon.</div>';
  const kartu = s => {
    const lunas = s.status === 'Lunas', buka = s.daftar.filter(k => !k.lunas), nl = s.daftar.length - buka.length;
    const baris = k => '<div class="gline kbl"><span><b>' + esc(pgTgl1(k.tgl)) + ' · ' + pgRp(k.nominal) + '</b><small>Sisa ' + pgRp(k.sisa) + (k.catatan ? ' · ' + esc(k.catatan) : '') + '</small></span>' +
      '<button class="gmini kbtag" data-gkblunas="' + esc(k.id) + '" data-gkbu="' + esc(s.u) + '">Tandai lunas</button></div>';
    return '<div class="person"><div class="top"><div class="who"><div class="ini">' + esc(s.n.split(' ').map(w => w.charAt(0)).join('').slice(0, 2)) + '</div><div style="min-width:0"><b>' + esc(s.n) + '</b><small>' + (lunas ? 'Semua kasbon lunas' : 'Sisa ' + pgRp(s.sisa)) + (nl ? ' · ' + nl + ' kasbon lunas' : '') + '</small></div></div><span class="badge ' + (lunas ? 'ok' : 'warn') + ' kbtag">' + s.status + '</span></div>' +
      (buka.length ? '<div style="margin:6px 0">' + buka.map(baris).join('') + '</div>' : '') +
      '<div class="gbtnrow"><button class="btn sm" data-gkbriw="' + esc(s.u) + '">Riwayat &amp; batalkan</button></div></div>';
  };
  const jalan = L.daftar.filter(s => s.status !== 'Lunas'), beres = L.daftar.filter(s => s.status === 'Lunas');
  return top + (jalan.length ? jalan.map(kartu).join('') : '<div class="empty">Tidak ada kasbon yang masih berjalan.</div>') +
    (beres.length ? '<details class="kblunas"><summary>' + beres.length + ' staff tanpa kasbon berjalan · lihat</summary><div style="margin:6px 0">' + beres.map(kartu).join('') + '</div></details>' : '');
}
function tarifIsi(T) {
  const kartu = s => '<section class="card flat"><div class="row"><div><b>' + esc(s.n) + '</b>' + (s.aktif ? '' : ' <span class="badge">Nonaktif</span>') + '<div class="gnote">' + (s.sekarang == null ? '<span class="gwarn">Tarif belum diatur</span>' : 'Sekarang ' + pgRp(s.sekarang) + ' per hari') + '</div></div><button class="btn sm" data-gtarbaru="' + esc(s.u) + '">+ Tarif baru</button></div>' +
    (s.tarif.length ? '<ul class="glist">' + s.tarif.map(t => '<li><span>Mulai ' + esc(pgTglPanjang(t.berlaku)) + '</span><b>' + pgRp(t.nominal) + '</b></li>').join('') + '</ul>' : '') + '</section>';
  if (!T.daftar.length) return '<div class="empty">Belum ada staff.</div>';
  const on = T.daftar.filter(s => s.aktif), off = T.daftar.filter(s => !s.aktif);
  return on.map(kartu).join('') + (off.length ? '<details class="kblunas"><summary>Staff nonaktif (' + off.length + ') · lihat</summary><div style="display:flex;flex-direction:column;gap:12px;margin-top:10px">' + off.map(kartu).join('') + '</div></details>' : '');
}

/* ---------- lembar isian ---------- */
const cari = u => PG.data ? PG.data.kartu.find(c => c.u === u) : null;
const segar = () => muat(PG.data ? PG.data.k : '');
function itemSheet(jenis, u, id) {
  const c = cari(u); if (!c) return;
  const pl = jenis === 'potlain', bon = jenis === 'bonus' || pl, k = PG.data.k, rid = uuid();
  const arr = jenis === 'bonus' ? c.bonus : pl ? c.potLain : (c.koreksi ? c.koreksi.items : []), it = id ? arr.find(x => x.id === id) || null : null;
  pgSheet((id ? 'Ubah ' : 'Tambah ') + (pl ? 'potongan' : jenis === 'bonus' ? 'bonus' : 'koreksi') + ' · ' + c.n,
    (jenis === 'bonus' && !id ? '<div class="fld"><label>Pilih dari daftar bonus</label><div class="grow2" id="gDaftar"><span class="gdim">Memuat daftar…</span></div></div>' : '') +
    pgFld('gNama', pl ? 'Nama potongan (mis. Stok opname)' : jenis === 'bonus' ? 'Nama bonus' : 'Judul bagian', 'maxlength="60" value="' + esc(bon ? (it ? it.nama : '') : (c.koreksi ? c.koreksi.judul : 'Koreksi periode sebelumnya')) + '"') +
    pgFld('gNom', pl ? 'Nominal potongan (Rp, tanpa minus)' : bon ? 'Nominal (Rp)' : 'Nominal (Rp, boleh minus)', 'maxlength="13" value="' + (it ? esc(pgRp(it.nominal).replace('Rp ', '')) : '') + '"') +
    pgFld('gCat', 'Catatan (opsional)', 'maxlength="120" value="' + esc(it ? it.catatan : '') + '"') +
    (id ? '<button class="btn danger" id="gDel" type="button">Hapus item ini</button>' : ''), 'Simpan', async () => {
    const nm = $('#gNama').value.trim(), n = pgCekAngka(pgVal('gNom'), jenis === 'koreksi' ? -PG_MAKS : 1, PG_MAKS, 'Nominal');
    if (jenis === 'koreksi' && n === 0) throw { pesan: 'Nominal koreksi tidak boleh nol.' };
    if (jenis !== 'koreksi' && !nm) throw { pesan: 'Nama ' + (pl ? 'potongan' : 'bonus') + ' wajib diisi.' };
    const d = { reqId: rid, k, u, jenis, id: id || '', nama: nm, nominal: String(n), catatan: $('#gCat').value };
    antre({ u, k, label: (id ? 'Ubah ' : '') + (pl ? 'Potongan: ' : jenis === 'bonus' ? 'Bonus: ' : 'Koreksi: ') + (nm || 'Koreksi'), tanda: pl ? '- ' : (n < 0 ? '- ' : '+ '), n: Math.abs(n),
      jalan: () => ubah('item', d).then(() => { if (jenis === 'bonus' && PG.dbonus && nm) { PG.dbonus = PG.dbonus.filter(x => x.nama.toLowerCase() !== nm.toLowerCase()); PG.dbonus.unshift({ nama: nm, nominal: n }); } }) });
    return false;
  });
  pgUang('gNom', !bon);
  if ($('#gDaftar')) daftarBonus();
  const del = $('#gDel');
  if (del) del.onclick = () => { closeSheet(); dlg({ kind: 'ask', title: 'Hapus item ini?', text: 'Item akan dihapus dari kartu.', btns: [{ t: 'Batal' }, { t: 'Ya, hapus', primary: true, fn: async () => {
    try { await ubah('hapus_item', { k, id }); segar(); pgOk('Item dihapus'); } catch (e) { pgGagal('Item belum terhapus', e); } } }] }); };
}
function daftarBonus() {
  const box = $('#gDaftar'); if (!box) return;
  const tampil = () => { if (!$('#gDaftar')) return; const a = PG.dbonus || [];
    box.innerHTML = a.length ? a.map((x, i) => '<button type="button" class="chip" data-dbi="' + i + '">' + esc(x.nama) + ' · ' + pgRp(x.nominal) + '<span data-dbx="' + i + '" aria-label="Hapus dari daftar" style="margin-left:4px;font-weight:700;color:var(--warn)">✕</span></button>').join('') : '<span class="gdim">Daftar masih kosong. Bonus yang Anda simpan akan otomatis masuk ke sini.</span>'; };
  box.onclick = async e => {
    const x = e.target.closest('[data-dbx]');
    if (x) { const it = PG.dbonus[+x.dataset.dbx]; if (!it) return; box.innerHTML = '<span class="gdim">Menghapus…</span>';
      try { PG.dbonus = await ubah('bonus_daftar_hapus', { nama: it.nama }); } catch (er) { toast('Belum terhapus. Coba lagi.', 'err'); } tampil(); return; }
    const c = e.target.closest('[data-dbi]'); if (!c) return; const b = PG.dbonus[+c.dataset.dbi]; if (!b) return;
    $('#gNama').value = b.nama; $('#gNom').value = String(b.nominal).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    box.querySelectorAll('.chip').forEach(k => k.setAttribute('aria-pressed', k === c ? 'true' : 'false'));
  };
  if (PG.dbonus) return tampil();
  ubah('bonus_daftar', {}).then(a => { PG.dbonus = a || []; tampil(); }).catch(() => { if ($('#gDaftar')) box.innerHTML = '<span class="gdim">Daftar belum bisa dimuat. Ketik manual dulu.</span>'; });
}
function uangSheet(judul, label, nilai, aksi, u, ekstra, info, maks) {
  const k = PG.data.k;
  pgSheet(judul, (info ? '<p>' + info + '</p>' : '') + pgFld('gNom', label, 'maxlength="13" value="' + (nilai ? esc(pgRp(nilai).replace('Rp ', '')) : '') + '"'), 'Simpan', async () => {
    const d = Object.assign({ k, u }, ekstra || {});
    if (aksi === 'cicilan') { const n = pgCekAngka(pgVal('gNom'), 0, maks != null ? maks : PG_MAKS, 'Cicilan'); d.nominal = String(n);
      antre({ u, k, kb: true, label: 'Cicilan kasbon (diganti jadi)', tanda: '- ', n, jalan: () => ubah(aksi, d) }); }
    else { const n = pgCekAngka(pgVal('gNom'), 0, PG_MAKS, 'Nominal potongan'); d.nominal = String(n);
      antre({ u, k, label: 'Potongan terlambat (diganti jadi)', tanda: '- ', n, jalan: () => ubah(aksi, d) }); }
    return false;
  });
  pgUang('gNom', false);
}
function harianSheet(u, tgl) {
  const c = cari(u); if (!c) return; const h = c.hari.find(x => x.tgl === tgl); if (!h) return; const k = PG.data.k;
  pgSheet('Gaji harian · ' + c.n + ' · ' + h.nama + ', ' + h.tglPendek,
    '<p>' + (h.tarif != null ? 'Tarif biasa: <b>' + esc(pgRp(h.tarif)) + '</b>. ' : 'Tarif belum diatur. ') + 'Isi jumlah yang dibayarkan untuk hari ini saja. Hari lain tidak berubah.</p>' +
    pgFld('gNom', 'Gaji hari ini (Rp)', 'maxlength="13" value="' + (h.sesuai || h.gaji ? esc(pgRp(h.gaji).replace('Rp ', '')) : '') + '"') +
    pgFld('gCat', 'Catatan (mis. pulang jam 12)', 'maxlength="120" value="' + esc(h.ket || '') + '"') +
    (h.sesuai ? '<button class="btn danger" id="gDel" type="button">Kembalikan ke tarif biasa</button>' : ''), 'Simpan', async () => {
    await ubah('harian', { k, u, tgl, nominal: pgVal('gNom'), catatan: $('#gCat').value }); segar(); return 'Tersimpan';
  });
  pgUang('gNom', false);
  const del = $('#gDel');
  if (del) del.onclick = () => { closeSheet(); dlg({ kind: 'ask', title: 'Kembalikan ke tarif biasa?', text: 'Gaji hari ini kembali memakai tarif biasa.', btns: [{ t: 'Batal' }, { t: 'Ya, kembalikan', primary: true, fn: async () => {
    try { await ubah('harian_hapus', { k, u, tgl }); segar(); pgOk('Dikembalikan ke tarif biasa'); } catch (e) { pgGagal('Belum berhasil dikembalikan', e); } } }] }); };
}
function kasbonSheet() {
  const rid = uuid();
  pgSheet('Kasbon baru', '<div class="fld"><label for="gStaff">Staff</label><select class="sel" id="gStaff" style="width:100%">' + PG.data.tr.daftar.map(s => '<option value="' + esc(s.u) + '">' + esc(s.n) + '</option>').join('') + '</select></div>' +
    '<div class="fld"><label for="gTgl">Tanggal diberikan</label><input type="date" id="gTgl" value="' + hariIni() + '"></div>' + pgFld('gNom', 'Nominal (Rp)', 'maxlength="13"') + pgFld('gCat', 'Catatan (opsional)', 'maxlength="120"'), 'Simpan', async () => {
    const sel = $('#gStaff'), u = sel.value, tg = $('#gTgl').value, n = pgCekAngka(pgVal('gNom'), 1, PG_MAKS, 'Nominal kasbon');
    if (!u) throw { pesan: 'Pilih staff dulu.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tg)) throw { pesan: 'Tanggal kasbon wajib diisi.' };
    const nmS = sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text : u, d = { reqId: rid, u, tgl: tg, nominal: String(n), catatan: $('#gCat').value };
    antre({ u, kb: true, label: 'Kasbon baru · ' + nmS + ' · ' + pgTgl1(tg), tanda: '', n, jalan: () => ubah('kasbon_baru', d) });
    return false;
  });
  pgUang('gNom', false);
}
function tarifSheet(u) {
  const s = PG.data.tr.daftar.find(x => x.u === u); if (!s) return;
  pgSheet('Tarif baru · ' + s.n, '<div class="fld"><label for="gTgl">Berlaku mulai tanggal</label><input type="date" id="gTgl" value="' + hariIni() + '"></div>' + pgFld('gNom', 'Gaji harian (Rp)', 'maxlength="13"') + '<p>Tarif lama tidak berubah. Tarif baru dipakai mulai tanggal itu.</p>', 'Simpan', async () => {
    await ubah('tarif', { u, berlaku: $('#gTgl').value, nominal: pgVal('gNom') }); segar(); return 'Tarif tersimpan';
  });
  pgUang('gNom', false);
}
function riwayatKasbon(u) {
  const s = PG.data.kb.daftar.find(x => x.u === u); if (!s) { closeSheet(); return; }
  openSheet('<h3>' + svg('history', 22) + 'Riwayat kasbon · ' + esc(s.n) + '</h3>' + s.daftar.map(k => {
    let aksi = k.lunas ? (k.manual ? '<button class="btn sm" type="button" data-kbbuka="' + esc(k.id) + '">Buka lagi</button>' : '') : '<button class="btn sm" type="button" data-kblunas="' + esc(k.id) + '">Tandai lunas</button>';
    aksi += ' <button class="btn sm danger" type="button" data-kbbatal="' + esc(k.id) + '">Batalkan</button>';
    const cic = k.cicilan.length ? '<ul class="glist">' + k.cicilan.map(c => '<li><span>Periode ' + esc(pgTglPanjang(c.periode)) + '</span><b>' + pgRp(c.nominal) + '</b></li>').join('') + '</ul>' : '<div class="gnote">Belum ada cicilan.</div>';
    const ket = pgRp(k.nominal) + (k.catatan ? ' · ' + esc(k.catatan) : '') + '<br>Sudah dicicil ' + pgRp(k.dibayar) + ' · ' + (k.lunas ? 'Lunas' + (k.diputihkan ? ' (sisa ' + pgRp(k.diputihkan) + ' dianggap lunas)' : '') : 'Sisa ' + pgRp(k.sisa));
    return '<div class="card flat"><div class="row"><b>' + esc(pgTglPanjang(k.tgl)) + '</b><span class="badge ' + (k.lunas ? 'ok' : 'warn') + '">' + (k.lunas ? 'Lunas' : 'Terbuka') + '</span></div><div class="gnote">' + ket + '</div>' + cic + '<div class="gbtnrow" style="margin-top:8px">' + aksi + '</div></div>';
  }).join('') + '<div class="btnrow"><button class="btn primary flex1" id="gTutup">Tutup</button></div>');
  $('#gTutup').onclick = closeSheet;
  $('#sheet').onclick = e => {
    const b = e.target.closest('[data-kbbatal],[data-kbbuka],[data-kblunas]'); if (!b || b.disabled) return;
    const k = s.daftar.find(x => x.id === (b.dataset.kbbatal || b.dataset.kbbuka || b.dataset.kblunas)); if (!k) return;
    if (b.dataset.kbbatal) batalKasbon(s, k); else if (b.dataset.kbbuka) kasbonAksi(s, k, 'kasbon_buka'); else kasbonAksi(s, k, 'kasbon_lunas', true);
  };
}
function kasbonAksi(s, k, aksi, dariRiwayat) {   // Tandai lunas / Buka lagi
  const lunas = aksi === 'kasbon_lunas';
  dlg({ kind: 'ask', title: lunas ? 'Tandai kasbon ini lunas?' : 'Buka lagi kasbon ini?',
    text: s.n + ' · ' + pgRp(k.nominal) + ' · ' + pgTglPanjang(k.tgl) + (lunas ? '. Sisa ' + pgRp(k.sisa) + ' dianggap lunas. Kasbon lain tidak ikut berubah.' : '. Hanya kasbon ini yang dibuka lagi; statusnya kembali Terbuka dan sisanya dihitung lagi di gaji.'),
    btns: [{ t: lunas ? 'Batal' : 'Tidak' }, { t: lunas ? 'Ya, tandai lunas' : 'Ya, buka lagi', primary: true, fn: () => {
      if (dariRiwayat || !lunas) closeSheet();
      antre({ u: s.u, kb: true, label: (lunas ? 'Tandai lunas · ' : 'Buka lagi · ') + s.n + ' · kasbon ' + pgTgl1(k.tgl), tanda: '', n: k.nominal, jalan: () => ubah(aksi, { id: k.id }) });
    } }] });
}
function batalKasbon(s, k) {
  openSheet('<h3>' + svg('x', 22) + 'Batalkan kasbon · ' + esc(s.n) + '</h3><p>Kasbon ' + pgRp(k.nominal) + ' tanggal ' + esc(pgTglPanjang(k.tgl)) + ' tidak akan dihitung lagi di gaji. Datanya tetap tersimpan.</p>' +
    pgFld('gAlasan', 'Alasan pembatalan (wajib)', 'maxlength="120" placeholder="Contoh: salah input nominal"') +
    '<p id="gMsg" class="lmsg err" style="text-align:left;min-height:18px"></p><div class="btnrow"><button class="btn flex1" id="gNo" type="button">Kembali</button><button class="btn danger flex1" id="gOk" type="button">Batalkan kasbon</button></div>');
  $('#gAlasan').oninput = () => { $('#gMsg').textContent = ''; };
  $('#gNo').onclick = () => riwayatKasbon(s.u);
  $('#gOk').onclick = () => {
    const al = $('#gAlasan').value.trim();
    if (al.length < 3) { $('#gMsg').textContent = 'Alasan wajib diisi, minimal 3 huruf.'; return; }
    dlg({ kind: 'ask', title: 'Yakin batalkan kasbon ini?', text: s.n + ' · ' + pgRp(k.nominal) + ' · ' + pgTglPanjang(k.tgl), btns: [{ t: 'Tidak' }, { t: 'Ya, batalkan', primary: true, fn: () => {
      closeSheet(); antre({ u: s.u, kb: true, label: 'Batalkan · ' + s.n + ' · kasbon ' + pgTgl1(k.tgl), tanda: '', n: k.nominal, jalan: () => ubah('kasbon_batal', { id: k.id, alasan: al }) });
    } }] });
  };
}

/* ---------- klik ---------- */
function klik(e) {
  const t = e.target; let a;
  if ((a = t.closest('[data-gtab]'))) { PG.tab = a.dataset.gtab; gambar(); return; }
  if ((a = t.closest('[data-gnav]'))) { if (!a.disabled) pindah(a.dataset.gnav); return; }
  if (t.closest('[data-gretry]')) { muat(''); return; }
  if (!PG.data) return;
  if ((a = t.closest('[data-gbayar]'))) { if (a.disabled) return; const on = a.dataset.gbayar === '1', lepas = sibuk(a, 'Menyimpan…');
    ubah('bayar', { k: PG.data.k, sudah: on }).then(segar).then(() => pgOk(on ? 'Ditandai sudah dibayar' : 'Tanda dibayar dibatalkan')).catch(x => { lepas(); pgGagal('Status belum tersimpan', x); }); return; }
  if (t.closest('[data-gcetak]')) { pgCetak(PG.data); return; }
  if ((a = t.closest('[data-gqulang]'))) { antreUlang(a.dataset.gqulang); return; }
  if ((a = t.closest('[data-gqbuang]'))) { antreBuang(a.dataset.gqbuang); return; }
  if ((a = t.closest('[data-gbonus]'))) { itemSheet('bonus', a.dataset.gbonus); return; }
  if ((a = t.closest('[data-gpotlain]'))) { itemSheet('potlain', a.dataset.gpotlain); return; }
  if ((a = t.closest('[data-gkorbaru]'))) { itemSheet('koreksi', a.dataset.gkorbaru); return; }
  if ((a = t.closest('[data-gitem]'))) { itemSheet(a.dataset.gjenis, a.dataset.gu, a.dataset.gitem); return; }
  if ((a = t.closest('[data-gharian]'))) { const p = a.dataset.gharian.split('|'); harianSheet(p[0], p[1]); return; }
  if ((a = t.closest('[data-gpot]'))) { const u = a.dataset.gpot, c = cari(u); uangSheet('Potongan terlambat · ' + (c ? c.n : ''), 'Nominal potongan (Rp)', c ? c.potongan.nominal : 0, 'potongan', u); return; }
  if ((a = t.closest('[data-gcic]'))) {
    const u = a.dataset.gcic, c = cari(u), b = c && c.kasbon ? c.kasbon.baris.find(x => x.id === a.dataset.gkb) : null; if (!b) return;
    uangSheet('Cicilan · ' + c.n, 'Cicilan kasbon ini (Rp, boleh 0)', b.cicilan, 'cicilan', u, { kasbon: b.id },
      'Kasbon ' + esc(b.tglPendek) + ' · ' + esc(pgRp(b.nominal)) + '. Paling banyak ' + esc(pgRp(b.maks)) + '.' + (b.tunggu ? ' Kasbon sebelumnya harus selesai dulu (boleh dibayar di minggu yang sama).' : ''), b.maks);
    return;
  }
  if (t.closest('[data-gkbbaru]')) { kasbonSheet(); return; }
  if ((a = t.closest('[data-gkbriw]'))) { riwayatKasbon(a.dataset.gkbriw); return; }
  if ((a = t.closest('[data-gkblunas]'))) { const s = PG.data.kb.daftar.find(x => x.u === a.dataset.gkbu), k = s && s.daftar.find(x => x.id === a.dataset.gkblunas); if (s && k) kasbonAksi(s, k, 'kasbon_lunas'); return; }
  if ((a = t.closest('[data-gtarbaru]'))) { tarifSheet(a.dataset.gtarbaru); return; }
}
