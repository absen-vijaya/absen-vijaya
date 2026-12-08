// FITUR GAJI · Tampilan kartu gaji, navigasi periode, kerangka loading, cetak (disalin dari JS_Gaji lama). Dipakai menu Gaji (admin) & Gaji Saya (staf).
import { $, esc, I, svg, dow, ymdAdd, sibuk, openSheet, closeSheet, dlg } from '../../js/ui.js';
import { merah, hbJenisW, hbPendek } from '../../js/hb.js';

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export function pgRp(n) { let s = String(Math.round(+n || 0)); const ng = s.charAt(0) === '-'; if (ng) s = s.slice(1); return (ng ? '-' : '') + 'Rp ' + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
export const pgTgl1 = t => { const p = String(t).split('-'); return (+p[2]) + ' ' + BLN[+p[1] - 1].slice(0, 3); };
export const pgTglPanjang = t => { const p = String(t).split('-'); return HARI[dow(t)] + ', ' + (+p[2]) + ' ' + BLN[+p[1] - 1] + ' ' + p[0]; };
export const pgRentang = k => { const m = ymdAdd(k, -6); return HARI[dow(m)] + ' ' + pgTgl1(m) + ' – ' + HARI[dow(k)] + ' ' + pgTgl1(k) + ' ' + k.slice(0, 4); };
export const pgOk = (t, x) => dlg({ kind: 'ok', title: t, text: x || '', auto: 1800 });
export const pgGagal = (t, e) => dlg({ kind: 'err', title: t, text: (e && e.pesan) || 'Coba lagi sebentar lagi.', btns: [{ t: 'Tutup', primary: true }] });
export const pgErr = (m, a) => '<div class="empty">' + esc(m) + '<br><button class="btn sm" ' + a + '="1" style="margin-top:10px">Coba lagi</button></div>';

/* Kasbon di kartu: satu blok per kasbon */
function pgKasbonKartu(c, bisa) {
  const kb = c.kasbon; if (!kb) return '';
  const gar = 'style="margin-top:8px;padding-top:8px;border-top:1px dashed #c9c9c9"';
  const isi = kb.baris.map((b, i) => '<div ' + (i ? gar : '') + '>' +
    '<div class="gline"><span><b>Kasbon ' + esc(b.tglPendek) + ' · ' + pgRp(b.nominal) + '</b>' + (b.catatan ? '<small>' + esc(b.catatan) + '</small>' : '') + '</span></div>' +
    (b.sebelum > 0 ? '<div class="gline"><span>Sudah dicicil sebelumnya</span><b>' + pgRp(b.sebelum) + '</b></div>' : '') +
    '<div class="gline"><span>Cicilan periode ini</span><b>' + (b.adaCicilan ? pgRp(b.cicilan) : '-') + '</b>' + (bisa && !b.manual ? '<button class="gmini noprint" data-gcic="' + esc(c.u) + '" data-gkb="' + esc(b.id) + '">Atur</button>' : '') + '</div>' +
    '<div class="gline"><span>Sisa kasbon ini</span><b>' + (b.lunas ? (b.manual ? 'Lunas (ditandai)' : 'Lunas') : pgRp(b.sisa)) + '</b></div>' +
    (b.tunggu ? '<div class="gdim">Menunggu kasbon sebelumnya selesai</div>' : '') + '</div>').join('');
  const tot = kb.baris.length > 1 ? '<div class="gline" ' + gar + '><span>Total cicilan periode ini</span><b>' + (kb.cicilan ? '- ' : '') + pgRp(kb.cicilan) + '</b></div>' : '';
  return '<section class="gsec"><h5>Kasbon</h5>' + isi + tot + '</section>';
}
// o: {admin, bisa, cetak, rentang, k, antreHtml(u,k), antreAda(u,k)}
export function pgKartu(c, o) {
  const adm = !!o.admin, bisa = adm && !!o.bisa;
  const hari = c.hari.map(h => {
    let v = h.st === 'masuk' ? (h.tanpaTarif ? '<span class="gwarn">Tarif belum diatur</span>' : pgRp(h.gaji)) : '<span class="gdim">' + (h.st === 'belum' ? 'Belum' : 'Libur') + '</span>';
    if (h.sesuai) v += '<small>' + (h.ket ? esc(h.ket) + ' · ' : '') + 'disesuaikan</small>';
    const aksi = bisa ? '<td class="g-b noprint">' + (h.st === 'masuk' ? '<button class="gmini noprint" data-gharian="' + esc(c.u) + '|' + esc(h.tgl) + '">' + (h.sesuai ? 'Ubah' : 'Atur') + '</button>' : '') + '</td>' : '';
    const hm = merah(h.tgl);
    return '<tr' + (hm ? ' class="hbr-' + (hm.j === 'CB' ? 'cb' : 'ln') + '"' : '') + '><td>' + esc(h.nama) + ', ' + esc(h.tglPendek) + (hm ? '<small class="hbx">' + esc(hbJenisW(hm, h.tgl) + ' · ' + hbPendek(hm)) + '</small>' : '') + '</td><td class="g-r">' + v + '</td>' + aksi + '</tr>';
  }).join('');
  const bonus = c.bonus.length ? c.bonus.map(b => '<div class="gline"><span>' + esc(b.nama) + (b.catatan ? '<small>' + esc(b.catatan) + '</small>' : '') + '</span><b>' + pgRp(b.nominal) + '</b>' + (bisa ? '<button class="gmini noprint" data-gitem="' + esc(b.id) + '" data-gjenis="bonus" data-gu="' + esc(c.u) + '">Ubah</button>' : '') + '</div>').join('') : '<div class="gdim">Tidak ada bonus</div>';
  const tl = c.telat.kali ? c.telat.kali + ' kali terlambat, total ' + c.telat.menit + ' menit' : 'Tidak ada keterlambatan';
  const telat = c.telat.kali && (adm || o.cetak); /* stabilo merah: kartu admin + cetak, bukan Gaji Saya staff */
  const pot = '<div class="gline' + (telat ? ' gtelat' : '') + '"><span>' + (telat ? '<i class="gtelat-ik" aria-hidden="true">⏰</i><b class="gtelat-lbl">TERLAMBAT</b> ' : '') + esc(tl) + '</span><b>' + (c.potongan.nominal ? '- ' : '') + pgRp(c.potongan.nominal) + '</b>' + (bisa ? '<button class="gmini noprint" data-gpot="' + esc(c.u) + '">Atur</button>' : '') + '</div>';
  const pl = c.potLain || [], potl = (pl.length || bisa) ? '<section class="gsec"><h5>Potongan lain' + (bisa ? '<button class="gmini noprint" data-gpotlain="' + esc(c.u) + '">+ Potongan</button>' : '') + '</h5>' + (pl.length ? pl.map(b =>
    '<div class="gline"><span>' + esc(b.nama) + (b.catatan ? '<small>' + esc(b.catatan) + '</small>' : '') + '</span><b>- ' + pgRp(b.nominal) + '</b>' + (bisa ? '<button class="gmini noprint" data-gitem="' + esc(b.id) + '" data-gjenis="potlain" data-gu="' + esc(c.u) + '">Ubah</button>' : '') + '</div>').join('') : '<div class="gdim">Tidak ada potongan lain</div>') + '</section>' : '';
  const kor = c.koreksi ? '<section class="gsec"><h5>' + esc(c.koreksi.judul) + '</h5>' + c.koreksi.items.map(k =>
    '<div class="gline"><span>' + (k.catatan ? esc(k.catatan) : 'Penyesuaian') + '</span><b>' + (k.nominal < 0 ? '- ' + pgRp(-k.nominal) : '+ ' + pgRp(k.nominal)) + '</b>' + (bisa ? '<button class="gmini noprint" data-gitem="' + esc(k.id) + '" data-gjenis="koreksi" data-gu="' + esc(c.u) + '">Ubah</button>' : '') + '</div>').join('') + '</section>' : '';
  const ada = bisa && o.antreAda && o.antreAda(c.u, o.k);
  return '<article class="gkartu"><header class="ghead"><b>' + esc(c.n) + '</b><small>' + esc(o.rentang) + '</small></header>' +
    '<table class="ghari">' + hari + '</table><p class="gcatatan">Libur = tidak masuk kerja.</p>' +
    '<div class="gsub"><span>Gaji pokok (' + c.hadir + ' hari masuk)</span><b>' + pgRp(c.pokok) + '</b></div>' +
    '<section class="gsec"><h5>Bonus' + (bisa ? '<button class="gmini noprint" data-gbonus="' + esc(c.u) + '">+ Bonus</button>' : '') + '</h5>' + bonus + '</section>' +
    '<section class="gsec"><h5>Potongan terlambat</h5>' + pot + '</section>' + potl + kor + pgKasbonKartu(c, bisa) +
    (bisa && o.antreHtml ? o.antreHtml(c.u, o.k) : '') +
    '<footer class="gtot"><span>TOTAL DITERIMA</span><b>' + pgRp(c.total) + '</b></footer>' +
    (ada ? '<p class="gq-cat noprint">Total di atas belum termasuk isian yang sedang disimpan/gagal. Angka diperbarui otomatis setelah tersimpan.</p>' : '') +
    (bisa ? '<div class="gaksi noprint"><button class="gmini" data-gkorbaru="' + esc(c.u) + '">+ Koreksi</button></div>' : '') + '</article>';
}
export function pgNav(d, admin) {
  const bd = d.dibayar ? 'ok' : 'warn';
  return '<div class="gbar"><button class="gnav" data-gnav="' + esc(d.prev) + '" aria-label="Periode sebelumnya">' + I('chevl', 20) + '</button><div class="gjudul"><b>' + esc(pgRentang(d.k)) + '</b><span class="badge ' + bd + '">' + esc(d.status) + '</span></div><button class="gnav" ' + (d.next ? 'data-gnav="' + esc(d.next) + '"' : 'disabled') + ' aria-label="Periode berikutnya">' + I('chev', 20) + '</button></div>' +
    (d.arsip ? '<div class="note info" style="margin-top:8px">' + I('archive', 18) + '<span><b>Periode ini sudah diarsip.</b> Kartu gaji dibekukan saat diarsip dan tidak bisa diubah lagi. Absen lengkapnya ada di Google Sheet salinan.</span></div>' : '') +
    (admin ? '<div class="grow2">' + (d.bulan ? '<select class="sel" id="gBulan" aria-label="Pilih bulan">' + d.bulan.map(b => '<option value="' + esc(b.k) + '"' + (b.terpilih ? ' selected' : '') + '>' + esc(b.label) + '</option>').join('') + '</select>' : '') + (d.k !== d.berjalan ? '<button class="btn sm" data-gnav="' + esc(d.berjalan) + '">Periode berjalan</button>' : '') + '</div>' : '');
}
/* Kerangka loading: bentuknya sama dengan isi asli, jadi saat data datang tidak ada yang bergeser */
const pgSk = (w, h) => '<span class="gsk" style="width:' + w + ';height:' + h + 'px"></span>';
export function pgSkKartu(o) {   // (1.6.2) kartu asli dengan data contoh, dijadikan bayangan: ukurannya sama dengan kartu yang akan muncul
  const k = o && o.k || '2026-01-01', hari = [0, 1, 2, 3, 4, 5, 6].map(i => ({ tgl: ymdAdd(k, i - 6), nama: HARI[dow(ymdAdd(k, i - 6))], tglPendek: pgTgl1(ymdAdd(k, i - 6)), st: 'masuk', gaji: 100000 }));
  const c = { u: '-', n: 'Memuat nama staff', hari, hadir: 7, pokok: 700000, telat: { kali: 0, menit: 0 }, potongan: { nominal: 0 }, bonus: [], potLain: [], koreksi: null, kasbon: null, total: 700000 };
  return pgKartu(c, Object.assign({ rentang: 'Memuat periode gaji' }, o || {})).replace('<article class="gkartu"', '<article class="gkartu skel" aria-hidden="true"');
}
export const skel = h => '<span class="sr">Memuat…</span><div class="skel" aria-hidden="true">' + h + '</div>';
export const fakeNav = k => ({ k, prev: k, next: null, berjalan: k, status: 'Belum dibayar', dibayar: false, bulan: [{ k, label: 'Desember 2026', terpilih: true }] });

/* Cetak (window.print langsung; halaman cetak hanya berisi kartu) */
export function pgCetak(d) {
  if (!d || !d.kartu.length) { pgGagal('Belum ada kartu untuk dicetak'); return; }
  const m = d.mulai, k = d.k;
  openSheet('<h3>' + svg('sheet', 22) + 'Cetak gaji</h3><p>Periode ' + esc(pgRentang(k)) + '. Biarkan tanggalnya bila mau cetak satu minggu penuh. Bila sebagian hari dan tidak sampai hari Kamis (misalnya tutup bulan), yang dicetak hanya gaji harian. Bila sampai hari Kamis, bonus, potongan, kasbon, dan koreksi ikut dicetak.</p>' +
    '<div class="two"><div class="fld"><label for="cDari">Dari tanggal</label><input type="date" id="cDari" value="' + m + '" min="' + m + '" max="' + k + '"></div><div class="fld"><label for="cSmp">Sampai tanggal</label><input type="date" id="cSmp" value="' + k + '" min="' + m + '" max="' + k + '"></div></div>' +
    '<p id="cMsg" class="lmsg err" style="text-align:left;min-height:18px"></p><div class="btnrow"><button class="btn flex1" id="cNo">Batal</button><button class="btn primary flex1" id="cOk">' + svg('sheet', 18) + 'Cetak</button></div>');
  $('#cNo').onclick = closeSheet;
  $('#cOk').onclick = function () {
    const a = $('#cDari').value, z = $('#cSmp').value;
    if (!a || !z || a < m || z > k) { $('#cMsg').textContent = 'Pilih tanggal di dalam periode ini saja.'; return; }
    if (z < a) { $('#cMsg').textContent = 'Tanggal akhir tidak boleh sebelum tanggal awal.'; return; }
    sibuk(this, 'Menyiapkan…'); setTimeout(() => { closeSheet(); cetakRentang(d, a, z); }, 150);
  };
}
function kartuSebagian(c, a, z, rg) {
  let tot = 0, n = 0;
  const rows = c.hari.filter(h => h.tgl >= a && h.tgl <= z).map(h => {
    let v = h.st === 'masuk' ? (h.tanpaTarif ? '<span class="gwarn">Tarif belum diatur</span>' : pgRp(h.gaji)) : '<span class="gdim">' + (h.st === 'belum' ? 'Belum' : 'Libur') + '</span>';
    if (h.st === 'masuk') { n++; tot += h.gaji || 0; } if (h.sesuai) v += '<small>' + (h.ket ? esc(h.ket) + ' · ' : '') + 'disesuaikan</small>';
    return '<tr><td>' + esc(h.nama) + ', ' + esc(h.tglPendek) + '</td><td class="g-r">' + v + '</td></tr>';
  }).join('');
  return '<article class="gkartu"><header class="ghead"><b>' + esc(c.n) + '</b><small>' + esc(rg) + '</small></header><table class="ghari">' + rows + '</table><p class="gcatatan">Gaji harian saja. Bonus, potongan, kasbon, dan koreksi dicetak bersama hari Kamis (gajian).</p><footer class="gtot"><span>GAJI HARIAN (' + n + ' hari masuk)</span><b>' + pgRp(tot) + '</b></footer></article>';
}
function cetakRentang(d, a, z) {
  let box = $('#gcetak'); if (!box) { box = document.createElement('div'); box.id = 'gcetak'; document.body.appendChild(box); }
  const penuh = a === d.mulai && z === d.k, rg = penuh ? pgRentang(d.k) : (HARI[dow(a)] + ' ' + pgTgl1(a) + ' – ' + HARI[dow(z)] + ' ' + pgTgl1(z) + ' ' + z.slice(0, 4));
  box.innerHTML = '<div class="gcetak-grid">' + d.kartu.map(c => {
    if (penuh) return pgKartu(c, { cetak: true, rentang: rg });
    if (z !== d.k) return kartuSebagian(c, a, z, rg);
    const hr = c.hari.filter(h => h.tgl >= a && h.tgl <= z); let pk = 0, n = 0; hr.forEach(h => { if (h.st === 'masuk') { n++; pk += h.gaji || 0; } });
    return pgKartu(Object.assign({}, c, { hari: hr, pokok: pk, hadir: n, total: c.total - c.pokok + pk }), { cetak: true, rentang: rg });
  }).join('') + '</div>';
  const bersih = () => { box.innerHTML = ''; removeEventListener('afterprint', bersih); };
  addEventListener('afterprint', bersih);
  try { print(); } catch (e) { bersih(); pgGagal('Cetak tidak bisa dibuka', { pesan: 'Coba buka aplikasi langsung di browser.' }); }
}

/* Gaya tambahan (disalin dari JS_Gaji lama: skelcss, kbcss, gqcss) */
if (!document.getElementById('gajicss')) {
  const st = document.createElement('style'); st.id = 'gajicss'; st.textContent =
    '.sr{position:absolute!important;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}' +
    '.skel{pointer-events:none;user-select:none}' +
    '.skel :is(b,small,.badge,.btn,button,select,.ini,.gnote,li>span,li>b,summary){color:transparent!important;background:var(--s-high)!important;border-color:transparent!important;box-shadow:none!important;border-radius:8px;animation:gskp 1.2s ease-in-out infinite}' +
    '.skel :is(button,.btn,select,.badge) :is(b,small,span){background:none!important;animation:none}.skel svg,.skel img{visibility:hidden}' +
    '.kbtag{flex:none;width:112px;min-height:30px;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;padding:0 8px;text-align:center;white-space:nowrap}.gline.kbl{align-items:center;padding:4px 0}.gline.kbl>span:first-child{flex:1 1 auto;min-width:0}.gline.kbl>.kbtag,.person .top>.kbtag{flex:0 0 112px!important;width:112px!important;max-width:112px}.kblunas{margin:6px 0 8px;border-top:1px dashed var(--glass-line);padding-top:6px}.kblunas summary{cursor:pointer;min-height:36px;display:flex;align-items:center;font-size:14px;font-weight:600;color:var(--primary);list-style:none}.kblunas summary::-webkit-details-marker{display:none}.kblunas summary::before{content:"\\25B8";margin-right:6px;transition:transform .15s}.kblunas[open] summary::before{transform:rotate(90deg)}' +
    '.gq .gline{align-items:flex-start}.gq small{display:block}.gq-kirim,.gq-antre{opacity:.85}.gq-gagal{background:rgba(239,68,68,.08);border-radius:8px;padding:4px 6px;color:#b91c1c}.gq-btn{display:flex;gap:6px;margin-top:4px}' +
    '.gq-putar{display:inline-block;width:12px;height:12px;margin-right:6px;vertical-align:-1px;border:2px solid currentColor;border-right-color:transparent;border-radius:50%;animation:rot .8s linear infinite}.gq-cat{font-size:12px;color:#b45309;margin:4px 0 0}' +
    '.gline.gtelat{background:#FCEBEB;border:2px solid #C62828;border-radius:8px;padding:6px 8px;color:#A32D2D;align-items:center;-webkit-print-color-adjust:exact;print-color-adjust:exact}.gline.gtelat b{color:#791F1F}.gtelat-ik{font-style:normal;margin-right:4px}.gtelat-lbl{font-weight:700;letter-spacing:.03em}';
  document.head.appendChild(st);
}
