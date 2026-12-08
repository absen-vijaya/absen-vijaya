// FITUR REKAP · tab MINGGUAN (Jumat sampai Kamis) + Koreksi absen. Tampilan sama dengan aplikasi lama (JS_Mingguan).
// Tanggal merah & libur menyusul di tahap Libur (sekarang belum ada).
import { S, call } from '../../js/inti.js';
import { $, esc, svg, A, toast, openSheet, closeSheet, sibuk, ymdAdd, dow } from '../../js/ui.js';
import { R, tabs, tp, BLNP, HARI3, tglPanjang, pgSk, skIsi, skNav, SK_N } from './bersama.js';
import { unduhExcel } from './excel.js';
import { merah, hbKelas, hbJenis, hbPendek, hbButuh } from '../../js/hb.js';

const W = { data: null, mulai: '', q: '', err: '' };
let el = null;
export const pasang = e => { el = e; };
export function buka() { gambar(); muat(); }

export async function muat(mulai) {
  let ok = true;
  if (mulai !== undefined) { W.mulai = mulai; W.data = null; }
  W.err = ''; if (!W.data) gambar();
  try { W.data = await call('rekap_minggu', { p_mulai: W.mulai || '' }); W.mulai = W.data.mulai; }
  catch (e) { ok = false; if (!W.data) W.err = e.pesan || 'Rekap mingguan belum bisa dimuat.'; }
  gambar(); return ok;
}
export const label = d => { const a = tp(d.mulai), b = tp(d.akhir); return HARI3[dow(d.mulai)] + ' ' + a.d + ' ' + BLNP[a.m - 1] + ' – ' + HARI3[dow(d.akhir)] + ' ' + b.d + ' ' + BLNP[b.m - 1] + ' ' + b.y; };

function sel(c, u, n) {
  if (c.t === 'masuk' || c.t === 'telat') {
    const ttl = (c.maaf ? 'Telat dimaafkan admin. ' : '') + (c.kor ? 'Koreksi admin: masuk ' + c.jam + (c.pulang ? ', pulang ' + c.pulang : '') : 'Masuk ' + c.jam + (c.pulang ? ', pulang ' + c.pulang + (c.auto ? ' (otomatis)' : '') : ''));
    return `<div class="cell${c.t === 'telat' ? ' late' : ''}${c.kor ? ' kor' : ''}" title="${esc(ttl)}">${c.t === 'telat' ? '<small>TERLAMBAT</small>' : ''}${esc(c.jam)}${c.kor ? '<small class="k">KOREKSI</small>' : ''}${c.maaf ? '<small>DIMAAFKAN</small>' : ''}</div>`;
  }
  if (c.t === 'libur') return '<div class="cell libur">LIBUR</div>';
  if (c.t === 'tidak') return `<button type="button" class="cell abs" data-kor="${esc(u)}|${c.tgl}" aria-label="Tidak masuk. Ketuk untuk koreksi absen ${esc(n)}">TIDAK MASUK</button>`;
  if (c.t === 'belum') return '<div class="cell kos">BELUM</div>';
  if (c.t === 'tutup') return '<div class="cell kos">TUTUP</div>';
  return '<div class="cell kos">–</div>';
}
// Kepala kolom hari: semua kolom punya baris keterangan setinggi sama, jadi angka tanggal selalu sejajar
function th(d) {
  const m = merah(d), cls = [d === W.data.hariIni ? 'td' : '', m ? hbKelas(m) : ''].filter(Boolean).join(' ');
  const ket = m ? (m.j === 'CB' ? '<span>CUTI BERSAMA</span><span>' + esc(hbPendek(m).toUpperCase()) + '</span>' : '<span>' + esc(m.s.toUpperCase()) + '</span>') : '';
  return `<th${cls ? ' class="' + cls + '"' : ''}${m ? ' title="' + esc(hbJenis(m) + ': ' + m.n) + '"' : ''}>${HARI3[dow(d)].toUpperCase()}<b>${tp(d).d}</b><small class="hbket">${ket}</small></th>`;
}
function skMinggu() {
  let r = ''; for (let i = 0; i < 5; i++) r += `<div style="display:flex;gap:8px;padding:6px 8px">${pgSk('120px', 48, 10)}${skIsi(48, 12)}</div>`;
  return SK_N + `<div class="wk-top" aria-hidden="true">${skNav()}<div class="wk-tools">${skIsi(52, 14)}${pgSk('170px', 52, 16)}</div><div class="legend">${[150, 90, 60, 100, 110].map(w => pgSk(w + 'px', 26, 8)).join('')}</div></div><div class="wk-scroll" style="margin-top:12px;padding:6px 0" aria-hidden="true">${r}</div>`;
}
function gambar() {
  if (A.page !== 'rekap' || R.tab !== 'minggu' || !el) return;
  const D = W.data;
  if (!D) { el.innerHTML = tabs() + (W.err ? `<div class="empty">${esc(W.err)}<br><button class="btn sm" data-wkretry="1" style="margin-top:10px">Coba lagi</button></div>` : skMinggu()); return; }
  hbButuh([D.mulai, D.akhir], gambar);
  const q = W.q.trim().toLowerCase(), rows = D.baris.filter(r => !q || r.n.toLowerCase().includes(q));
  const sub = D.mulai === D.jumatIni ? 'Minggu ini' : (D.mulai === ymdAdd(D.jumatIni, -7) ? 'Minggu lalu' : 'Gajian: Kamis ' + tp(D.akhir).d + ' ' + BLNP[tp(D.akhir).m - 1]);
  const h = tabs() + `<div class="wk-top"><div class="wk-nav"><button type="button" data-wkn="-7" aria-label="Minggu sebelumnya">${svg('chevl', 26)}</button><div><b>${esc(label(D))}</b><small>${esc(sub)}</small></div><button type="button" data-wkn="7" aria-label="Minggu berikutnya"${D.berikut ? '' : ' disabled'}>${svg('chev', 26)}</button></div>` +
    `<div class="wk-tools"><label class="srch">${svg('search', 22)}<input id="wkQ" type="search" placeholder="Cari nama (boleh dikosongkan)" value="${esc(W.q)}" autocomplete="off" aria-label="Cari nama"></label><button class="bigbtn" type="button" data-wkxl="1">${svg('dl', 22)}Unduh Excel</button></div>` +
    (D.arsip ? `<div class="note info" style="margin-top:10px">${svg('archive', 18)}<span><b>Minggu ini sudah diarsip ke Google Sheet.</b> Absen per orang tetap bisa dilihat di menu Riwayat (bertanda ARSIP). Tabel di bawah tidak lengkap untuk minggu ini.</span></div>` : '') +
    '<div class="legend"><span class="lg-ok">07:58 = MASUK TEPAT WAKTU</span><span class="lg-late">TERLAMBAT</span><span class="lg-libur">LIBUR</span><span class="lg-abs">TIDAK MASUK</span><span class="lg-kor">KOREKSI ADMIN</span><span class="lg-hb">TANGGAL MERAH</span></div></div>' +
    `<div class="wk-scroll" style="margin-top:12px"><table class="wk"><thead><tr><th class="nm">NAMA</th>${D.hari.map(th).join('')}<th class="tot">MASUK</th><th class="tot">TERLAMBAT</th><th class="tot">LIBUR</th><th class="tot">TIDAK MASUK</th></tr></thead><tbody>` +
    (rows.length ? rows.map(r => `<tr><td class="nm"><b>${esc(r.n)}</b><small>MASUK ${r.masuk} · <s>TERLAMBAT ${r.telat}</s><br>LIBUR ${r.libur}${r.tidak ? ' · <u>TIDAK MASUK ' + r.tidak + '</u>' : ' · TIDAK MASUK 0'}</small></td>${r.sel.map(c => '<td' + (merah(c.tgl) ? ' class="hbcol"' : '') + '>' + sel(c, r.u, r.n) + '</td>').join('')}<td class="tot">${r.masuk}</td><td class="tot">${r.telat}</td><td class="tot">${r.libur}</td><td class="tot">${r.tidak}</td></tr>`).join('')
      : '<tr><td colspan="12" style="padding:18px"><div class="empty" style="border:0">Tidak ada nama yang cocok.</div></td></tr>') +
    '</tbody></table></div><p style="font-size:14px;color:var(--fg-dim);margin:10px 2px" class="hide-d">Geser ke samping untuk melihat hari berikutnya. Kolom nama tetap terlihat. Ketuk kotak TIDAK MASUK bila staff sebenarnya bekerja tapi lupa absen.</p>';
  const ae = document.activeElement, keep = ae && ae.id === 'wkQ', pos = keep ? ae.selectionStart : 0;
  el.innerHTML = h;
  if (keep) { const qi = $('#wkQ'); qi.focus(); try { qi.setSelectionRange(pos, pos); } catch (e) { /* abaikan */ } }
}

export function input(e) { if (e.target.id === 'wkQ') { W.q = e.target.value; gambar(); } }
// true = klik sudah ditangani di sini. hariBasi = buang data tab Hari Ini (dipanggil setelah koreksi).
export function klik(e, hariBasi) {
  if (e.target.closest('[data-wkretry]')) { muat(W.mulai); return true; }
  const wn = e.target.closest('[data-wkn]');
  if (wn) { if (!wn.disabled) muat(ymdAdd(W.data ? W.data.mulai : W.mulai, +wn.dataset.wkn)); return true; }
  const xl = e.target.closest('[data-wkxl]');
  if (xl) { if (W.data) unduhExcel(W.data, label(W.data)); return true; }
  const ko = e.target.closest('[data-kor]');
  if (ko) { const [u, t] = ko.dataset.kor.split('|'); koreksi(u, t, hariBasi); return true; }
  return false;
}

function koreksi(u, tgl, hariBasi) {
  const r = W.data && W.data.baris.find(x => x.u === u), nama = r ? r.n : u;
  openSheet(`<h3>${svg('pencil', 22)}Koreksi Absen</h3><p>Dipakai kalau staff bekerja tapi lupa absen masuk.</p>` +
    `<div class="two"><div class="fld"><label>Staff</label><input value="${esc(nama)}" readonly style="text-transform:uppercase"></div><div class="fld"><label>Tanggal</label><input value="${esc(tglPanjang(tgl) + (merah(tgl) ? ' · ' + hbJenis(merah(tgl)) + ' ' + hbPendek(merah(tgl)) : ''))}" readonly></div></div>` +
    '<div class="two"><div class="fld"><label for="koM">Jam masuk</label><input id="koM" type="time"></div><div class="fld"><label for="koP">Jam pulang</label><input id="koP" type="time"></div></div>' +
    '<div class="fld"><label for="koA">Alasan (wajib)</label><input id="koA" type="text" maxlength="120" autocomplete="off" placeholder="Contoh: lupa absen, kerja normal"></div>' +
    `<div class="sheetnote">${svg('info', 18)}<span>Tidak ada foto dan lokasi karena ini koreksi admin. Di rekap hari itu tertulis <b>KOREKSI</b>. Terlambat atau tidaknya dihitung dari jam masuk yang diisi. Kejadian ini tercatat di Log.</span></div>` +
    '<p id="koMsg" class="lmsg err" style="text-align:left;min-height:18px"></p>' +
    '<div class="btnrow"><button class="btn flex1" id="koNo" style="min-height:54px;font-size:17px">BATAL</button><button class="btn primary flex1" id="koOk" style="min-height:54px;font-size:17px">SIMPAN KOREKSI</button></div>');
  ['koM', 'koP', 'koA'].forEach(id => $('#' + id).addEventListener('input', () => { $('#koMsg').textContent = ''; }));
  $('#koNo').onclick = closeSheet;
  $('#koOk').onclick = async function () {
    const m = $('#koM').value, p = $('#koP').value, a = $('#koA').value.trim(), msg = $('#koMsg');
    if (!m || !p) return (msg.textContent = 'Isi jam masuk dan jam pulang.');
    if (p <= m) return (msg.textContent = 'Jam pulang harus lebih besar dari jam masuk.');
    if (a.length < 3) return (msg.textContent = 'Alasan wajib diisi.');
    if (this.disabled) return;
    const balik = sibuk(this, 'Menyimpan koreksi…'); $('#koNo').disabled = true;
    try {
      const d = await call('koreksi_absen', { p: { username: u, tgl, masuk: m, pulang: p, alasan: a } });
      closeSheet(); hariBasi(); await muat();
      toast('Koreksi tersimpan\n' + nama + ' · ' + tglPanjang(tgl) + ' · ' + d.masuk + '–' + d.pulang + (d.late ? ' · Terlambat ' + d.lateMin + ' menit' : ' · Tepat waktu'), d.late ? 'warn' : '');
    } catch (er) { if (!S.tok) return; balik(); $('#koNo').disabled = false; msg.textContent = er.pesan || 'Belum tersimpan. Coba lagi.'; }
  };
}
