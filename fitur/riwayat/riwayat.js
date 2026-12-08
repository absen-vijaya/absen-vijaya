// FITUR RIWAYAT (admin & staf) · tampilan sama dengan aplikasi lama (JS_Riwayat). Staf hanya melihat datanya sendiri.
// Foto lebih dari 3 bulan = versi kecil (penerima foto memberi tanda '#kecil'), diberi keterangan.
// Bulan yang sudah diarsip (lebih dari 6 bulan) diambil dari Google Sheet lewat Apps Script foto (aksi 'arsip'), diberi tanda ARSIP.
import { S, call, setSesi, buka as bukaInti } from '../../js/inti.js';
import { CONFIG } from '../../js/config.js';
import { $, esc, svg, A, nowMs, ymdWib, ymdAdd, openSheet, closeSheet } from '../../js/ui.js';
import { merah, hbChip, hbButuh } from '../../js/hb.js';

const H = { range: '7', from: '', to: '', filter: 'semua', who: 'semua', limit: 8, open: {}, data: null, cache: {}, seq: 0, loading: false, err: '' };
const fDs = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const fmtTgl = t => { const p = String(t).split('-'); return fDs.format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]))).replace(/\./g, ''); };
const hariIni = () => ymdWib(nowMs());
const adm = () => S.user?.peran === 'admin';
let el = null, siapa = '';

/* ---------- dipanggil kerangka aplikasi ---------- */
export function buka(e) {
  el = e;
  if (siapa !== S.user?.u) { siapa = S.user?.u; Object.assign(H, { who: 'semua', filter: 'semua', range: '7', open: {}, data: null, cache: {}, staf: null }); }   // ganti akun: data lama dibuang
  if (!el._rw) { el._rw = 1; el.addEventListener('click', klik); el.addEventListener('change', ubah); }
  H.limit = 8; muat();
}
export async function perbarui() { H.cache = {}; if (!(await muat())) throw {}; }

function rentang() {
  const t = hariIni();
  if (H.range === '30') return { dari: ymdAdd(t, -29), sampai: t };
  if (H.range === 'bulan') return { dari: t.slice(0, 8) + '01', sampai: t };
  if (H.range === 'rentang') return { dari: H.from || ymdAdd(t, -6), sampai: H.to || t };
  return { dari: ymdAdd(t, -6), sampai: t };
}
async function muat() {
  const r = rentang(), key = [r.dari, r.sampai, H.who, H.filter].join('|'), my = ++H.seq;
  H.err = '';
  if (H.cache[key]) { H.data = H.cache[key]; H.loading = false; } else { H.data = null; H.loading = true; }
  gambar();
  try {
    const q = { dari: r.dari, sampai: r.sampai, filter: H.filter === 'semua' ? '' : H.filter, nama: H.who === 'semua' ? '' : H.who };
    const d = await call('riwayat', { p: q });
    if (d.arsipSampai && r.dari <= d.arsipSampai) await ambilArsip(d, { ...q, sampai: r.sampai < d.arsipSampai ? r.sampai : d.arsipSampai });
    if (my !== H.seq) return true;
    H.cache[key] = H.data = d; H.loading = false;
  } catch (e) { if (my !== H.seq) return false; H.loading = false; if (!H.data) H.err = e.pesan || 'Riwayat belum bisa dimuat.'; gambar(); return false; }
  gambar(); return true;
}

// Jembatan arsip: baris dari Google Sheet digabung dengan data Supabase. Gagal = data aktif tetap tampil + keterangan jelas.
async function ambilArsip(d, q) {
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 60000);
  try {
    const r = await (await fetch(CONFIG.FOTO_URL, { method: 'POST', signal: ctl.signal, body: JSON.stringify({ aksi: 'arsip', tok: S.tok, ...q }) })).json();
    if (!r?.ok) throw r;
    d.baris = d.baris.concat(r.data.baris).sort((a, b) => b.tgl.localeCompare(a.tgl) || String(a.n).localeCompare(String(b.n)));
    d.total += r.data.total; d.terpotong = d.terpotong || r.data.terpotong; d.arsipN = r.data.total;
  } catch (e) { d.arsipErr = (e && e.pesan) || 'Data arsip belum bisa diambil dari Google Sheet. Periksa sinyal lalu tekan Perbarui.'; }
  finally { clearTimeout(tm); }
}
const lokIst = (jam, toko, jarak, area) => !jam ? '-' : (!toko && jarak == null && !area ? 'Tidak ada data lokasi' : esc(toko || '-') + (jarak != null ? ' · ' + jarak + ' m' : '') + (area ? ' · ' + esc(area) : ''));
function kartu(r, a, batas) {
  const b = [r.late ? '<span class="badge err">Terlambat</span>' : `<span class="badge ok">${r.maaf ? 'Telat Dimaafkan' : 'Tepat Waktu'}</span>`];
  if (r.luar) b.push('<span class="badge warn">Di Luar Area</span>');
  if (r.auto) b.push('<span class="badge info">Pulang Otomatis</span>');
  if (r.kor) b.push('<span class="badge info">Koreksi Admin</span>');
  if (r.arsip) b.push(`<span class="badge">${svg('archive', 13)}ARSIP</span>`);
  let istCls = '', istVal = '–', istSub = 'Tidak istirahat';
  if (r.istMenit != null) { istVal = r.istMenit + ' menit'; istCls = r.istStatus === 'Normal' ? '' : 'bad'; istSub = r.istStatus === 'Normal' ? 'Normal' : 'Lewat ' + Math.max(1, r.istMenit - batas) + ' menit'; }
  else if (r.ist && r.istStatus === 'Lupa Selesai') { istVal = 'Lupa Selesai'; istCls = 'wr'; istSub = r.auto ? 'Ditutup otomatis' : 'Tidak diselesaikan'; }
  else if (r.ist) { istVal = 'Berjalan'; istSub = 'Mulai ' + r.ist; }
  const op = H.open[r.id], ini = String(r.n || '').split(' ').map(w => w.charAt(0)).join('').slice(0, 2);
  return `<article class="rec"><div class="rec-h"><div><div class="d">${svg('cal', 16)}${esc(fmtTgl(r.tgl))}</div>${merah(r.tgl) ? '<div class="hbrec">' + hbChip(r.tgl) + '</div>' : ''}${a ? `<div class="nm">${esc(r.n)}</div>` : ''}</div><div class="badges">${b.join('')}</div></div>` +
    `<div class="times"><div class="ph" aria-hidden="true"><b class="num" style="font-size:15px">${esc(ini)}</b>${svg('camera', 13)}</div>` +
    `<div class="${r.late ? 'bad' : ''}"><small>Masuk</small><b>${esc(r.masuk || '--:--')}</b><em>${r.late ? '+' + r.lateMin + ' menit' : (r.maaf ? 'Dimaafkan' : 'Tepat waktu')}</em></div>` +
    `<div class="${istCls}"><small>Istirahat</small><b>${esc(istVal)}</b><em>${esc(istSub)}</em></div>` +
    `<div class="${r.auto ? 'mid' : ''}"><small>Pulang</small><b>${esc(r.pulang || '--:--')}</b><em>${r.auto ? 'Otomatis' : (r.pulang ? 'Lengkap' : 'Belum')}</em></div></div>` +
    `<div class="rec-f"><span class="loc${r.luar ? ' out' : ''}">${svg('pin', 14)}<span>${esc(r.toko || '-')}${r.jarak != null ? ' · ' + r.jarak + ' m' : ''}${r.acc != null ? ' · akurasi ±' + r.acc + ' m' : ''}</span></span><button class="link" data-open="${esc(r.id)}" aria-expanded="${op ? 'true' : 'false'}">Detail${svg('chev', 14)}</button></div>` +
    (op ? `<dl class="detail"><div><dt>Toko terdekat</dt><dd>${esc(r.toko || '-')}</dd></div><div><dt>Jarak ke toko</dt><dd>${r.jarak != null ? r.jarak + ' m · ' : ''}${r.luar ? 'Di Luar Area' : 'Di Area'}</dd></div>` +
      `<div><dt>Selfie masuk</dt><dd>${r.fotoMasuk ? `<button class="link" data-foto="${esc(r.id)}:masuk">Selfie Tersimpan · Lihat</button>` : 'Tidak ada'}</dd></div>` +
      `<div><dt>Selfie pulang</dt><dd>${r.fotoPulang ? `<button class="link" data-foto="${esc(r.id)}:pulang">Selfie Tersimpan · Lihat</button>` : (r.auto ? 'Tidak ada (pulang otomatis)' : 'Tidak ada')}</dd></div>` +
      `<div><dt>Jam istirahat</dt><dd>${r.ist ? esc(r.ist) + ' – ' + esc(r.selesai || 'belum selesai') + (r.istMenit != null ? '<br>' + r.istMenit + ' menit, batas ' + batas + ' menit' : '') : 'Tidak istirahat'}</dd></div>` +
      `<div><dt>Status istirahat</dt><dd>${esc(r.istStatus || '-')}${r.istMenit != null && r.istStatus !== 'Normal' ? ' · lewat ' + Math.max(1, r.istMenit - batas) + ' menit' : ''}</dd></div>` +
      `<div><dt>Akurasi GPS</dt><dd>${r.acc != null ? '±' + r.acc + ' m' : '-'}</dd></div><div><dt>Lokasi mulai istirahat</dt><dd>${lokIst(r.ist, r.tokoIst, r.jarakIst, r.areaIst)}</dd></div><div><dt>Lokasi selesai istirahat</dt><dd>${lokIst(r.selesai, r.tokoSel, r.jarakSel, r.areaSel)}</dd></div></dl>` : '') + '</article>';
}
function gambar() {
  if (A.page !== 'riwayat' || !el) return;
  hbButuh([rentang().dari, rentang().sampai], gambar);
  const a = adm(), d = H.data, list = d ? d.baris : [], shown = list.slice(0, H.limit), t = hariIni(), r = rentang(), batas = d?.batas || 60;
  let h = '<div class="card stack" style="gap:12px">' + (a ? '' : '<div class="row"><span class="eyebrow">Hanya data Anda sendiri</span></div>') +
    '<div class="filters"><div class="eyebrow">Rentang waktu</div><div class="chips">' +
    [['7', '7 hari terakhir'], ['30', '30 hari terakhir'], ['bulan', 'Bulan ini'], ['rentang', 'Pilih rentang']].map(c => `<button class="chip" data-range="${c[0]}" aria-pressed="${H.range === c[0]}">${c[1]}</button>`).join('') + '</div>' +
    (H.range === 'rentang' ? `<div class="selrow"><input class="dateinp" type="date" id="dFrom" value="${r.dari}" max="${t}" aria-label="Dari tanggal"><span class="dim">sampai</span><input class="dateinp" type="date" id="dTo" value="${r.sampai}" max="${t}" aria-label="Sampai tanggal"></div><p class="cap" style="margin:0">Maksimal 62 hari sekali tampil.</p>` : '') +
    (a ? `<div class="selrow"><select class="sel" id="whoSel" aria-label="Filter nama"><option value="semua">Semua staff</option>${(d?.staf || H.staf || []).map(s => `<option value="${esc(s.u)}"${H.who === s.u ? ' selected' : ''}>${esc(s.n)}</option>`).join('')}</select></div>` : '') +
    '<div class="chips">' + [['semua', 'Semua'], ['terlambat', 'Terlambat'], ['luar', 'Di Luar Area'], ['auto', 'Pulang Otomatis']].map(c => `<button class="chip" data-filt="${c[0]}" aria-pressed="${H.filter === c[0]}">${c[1]}</button>`).join('') + '</div></div></div>';
  if (d?.staf) H.staf = d.staf;
  h += `<div class="row"><h2 style="margin:0;font:600 18px var(--font-d)">Daftar Kehadiran</h2><span class="dim" style="font-size:14.5px">${d ? d.total + ' catatan' : ''}</span></div>`;
  if (H.loading) { const c = { n: 'Memuat nama', u: '-', kor: false, tgl: t, auto: false, late: false, luar: false, masuk: '08:00', pulang: '20:00', lateMin: 0, fotoMasuk: false, fotoPulang: false };
    h += '<span class="sr">Memuat…</span><div class="cards skel" aria-hidden="true">' + [1, 2, 3, 4].map(i => kartu(Object.assign({ id: 'sk' + i }, c), a, batas)).join('') + '</div>'; }
  else if (H.err) h += `<div class="empty">${esc(H.err)}<br><button class="btn sm" data-retry="1" style="margin-top:10px">Coba lagi</button></div>`;
  else h += shown.length ? '<div class="cards">' + shown.map(x => kartu(x, a, batas)).join('') + '</div>' : '<div class="empty">Tidak ada catatan untuk filter ini.</div>';
  if (d?.arsipErr) h += `<div class="note err">${svg('warn', 18)}<span>${esc(d.arsipErr)} Data yang tampil hanya 6 bulan terakhir.</span></div>`;
  else if (d?.arsipN) h += `<p class="cap">${d.arsipN} catatan bertanda ARSIP diambil dari Google Sheet (data lebih dari 6 bulan).</p>`;
  if (d && d.terpotong) h += `<p class="cap">Hanya ${list.length} catatan terbaru yang ditampilkan. Persempit rentang tanggal untuk melihat sisanya.</p>`;
  if (list.length > shown.length) h += `<button class="btn" data-more="1">Tampilkan lebih banyak (${list.length - shown.length})</button>`;
  el.innerHTML = h;
}

function klik(e) {
  const t = e.target.closest('[data-range],[data-filt],[data-open],[data-more],[data-foto],[data-retry]'); if (!t) return;
  if (t.dataset.foto) { const [id, j] = t.dataset.foto.split(':'); return lihatFoto(id, j); }
  if (t.dataset.open) { H.open[t.dataset.open] = !H.open[t.dataset.open]; return gambar(); }
  if (t.dataset.more) { H.limit += 8; return gambar(); }
  if (t.dataset.range) H.range = t.dataset.range;
  else if (t.dataset.filt) H.filter = t.dataset.filt;
  H.limit = 8; muat();
}
function ubah(e) {
  if (e.target.id === 'whoSel') H.who = e.target.value;
  else if (e.target.id === 'dFrom') H.from = e.target.value;
  else if (e.target.id === 'dTo') H.to = e.target.value;
  else return;
  H.limit = 8; muat();
}

// Foto besar lewat penerima foto (Apps Script). Staf hanya bisa membuka fotonya sendiri (diperiksa di server).
async function lihatFoto(id, j) {
  openSheet(`<h3>${svg('camera', 22)}Selfie ${j === 'masuk' ? 'Masuk' : 'Pulang'}</h3><div class="empty"><span class="spin"></span> Memuat foto…</div><div class="btnrow"><button class="btn flex1" id="fotoTutup">Tutup</button></div>`);
  $('#fotoTutup').onclick = closeSheet;
  const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 60000); let r = null;
  try { r = await (await fetch(CONFIG.FOTO_URL, { method: 'POST', signal: ctl.signal, body: JSON.stringify({ aksi: 'lihat', tok: S.tok, k: [{ id, j }], kecil: false }) })).json(); }
  catch (x) { r = { ok: false, pesan: 'Foto belum bisa dimuat. Periksa sinyal lalu coba lagi.' }; }
  finally { clearTimeout(tm); }
  if (r?.kode === 'SESI' && S.tok) { closeSheet(); setSesi(null, null); return bukaInti('login'); }
  if ($('#sheetwrap').hidden) return;
  const src = r?.ok && r.data[id + ':' + j], box = $('#sheet .empty');
  const kecil = r?.ok && r.data[id + ':' + j + '#kecil'] ? '<p class="cap" style="margin:8px 0 0">Foto asli sudah dihapus (lebih dari 3 bulan), ini versi kecil.</p>' : '';
  if (box) { if (src && src !== 'x') box.outerHTML = `<img class="fotoview" alt="Selfie tersimpan" src="${src}">${kecil}`; else box.textContent = r?.pesan || 'Foto tidak bisa dimuat.'; }
}
