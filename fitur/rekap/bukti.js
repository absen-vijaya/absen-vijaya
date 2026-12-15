// FITUR REKAP · tab BUKTI (Bukti Mencoba Absen): staf yang tercatat telat padahal sudah mencoba absen lebih awal.
// Admin bisa Maafkan telat (dianggap tepat waktu di semua laporan, jam masuk asli tetap) atau Batalkan. Desain: desain/Mockup_BuktiMencoba*.png
import { S, call } from '../../js/inti.js';
import { esc, svg, A, ymdAdd, toast, dlg } from '../../js/ui.js';
import { R, tabs, fmtTgl, BLNP, tp, pgSk, skNav, SK_N } from './bersama.js';

const B = { data: null, tgl: '', err: '', f: 'perlu' };
const SEBAB = { sinyal: 'sinyal putus', server: 'sistem sedang ramai', kamera: 'kamera ditolak', wajah: 'cek wajah gagal', siap: 'pemeriksa wajah belum siap (sinyal lemah)', nol: 'wajah tak terlihat', gelap: 'terlalu gelap', tutup: 'wajah tertutup', posisi: 'posisi wajah belum pas', lokasi: 'lokasi belum terbaca', lain: 'gagal' };
let el = null, lihat = null, jmlT = 0;
export const pasang = (e, fnLihat) => { el = e; lihat = fnLihat; };
export function buka() { gambar(); muat(); }

// Lencana merah (tab BUKTI + titik di menu Rekap): hari ini + 7 hari terakhir yang belum dimaafkan
export async function jumlah() {
  if (Date.now() - jmlT < 5000) return; jmlT = Date.now();
  try { R.bukti = await call('bukti_jumlah'); } catch (e) { return; }
  const a = document.querySelector('a[data-go="rekap"]'), d = a?.querySelector('.nd');
  if (R.bukti && a && !d) a.insertAdjacentHTML('beforeend', '<i class="nd" aria-hidden="true"></i>');
  if (!R.bukti && d) d.remove();
  const t = document.querySelector('[data-rktab="bukti"]'); if (t) t.outerHTML = tabs().match(/<button[^>]*data-rktab="bukti"[\s\S]*?<\/button>/)[0];
}

export async function muat(tgl) {
  let ok = true;
  if (tgl !== undefined) { B.tgl = tgl; B.data = null; }
  B.err = ''; if (!B.data) gambar();
  try { B.data = await call('bukti', { p_tgl: B.tgl || '' }); B.tgl = B.data.tgl; }
  catch (e) { ok = false; if (!B.data) B.err = e.pesan || 'Bukti belum bisa dimuat.'; }
  gambar(); return ok;
}

const waktu = s => { const m = String(s || '').match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})/); return m ? tp(m[1]).d + ' ' + BLNP[tp(m[1]).m - 1] + ' ' + m[2] : ''; };
function kartu(r) {
  const km = m => m < 1000 ? m + ' m' : (m / 1000).toFixed(1).replace('.', ',') + ' km';
  const gagal = (r.gagal || []).map(g => g.jam + ' ' + (SEBAB[g.jenis] || 'gagal') + ' (' + (g.jarak == null ? 'tanpa lokasi' : km(g.jarak) + ' dari ' + g.tk) + ')' + (g.awal ? ' · terlalu awal' : '')).join(' · ');
  const curiga = (r.gagal || []).length && !(r.gagal || []).some(g => g.jarak != null && g.jarak <= 300 && !g.awal);
  return `<article class="person"><div class="top"><div style="min-width:0"><b style="font-size:16px">${esc(r.n)}${r.toko ? ' · ' + esc(r.toko) : ''}</b>` +
    `<small class="dim" style="display:block;font-size:14px">Mencoba <b>${esc(r.mencoba)}</b> · masuk <b>${esc(r.masuk)}</b> · jadwal ${esc(r.jadwal)}</small></div>` +
    (r.maaf ? '<span class="badge ok">Dimaafkan</span>' : `<span class="badge warn">Telat ${r.telat} menit</span>`) + '</div>' +
    (r.maaf ? `<div class="note info" style="margin:0"><span>Dimaafkan oleh ${esc(r.maaf.oleh)} · ${esc(waktu(r.maaf.waktu))} · <button type="button" data-bkbatal="${r.id}" style="background:none;border:0;padding:0;color:inherit;font:inherit;text-decoration:underline;font-weight:600;cursor:pointer">Batalkan</button></span></div>`
      : `<div class="note" style="margin:0"><span>Gagal: ${esc(gagal || '-')}</span></div>`
      + (r.maaf || !curiga ? '' : `<div class="note err" style="margin:0"><span><b>Perlu hati-hati:</b> tidak ada percobaan dari dekat toko di jam wajar. Pastikan dulu sebelum memaafkan.</span></div>`)) +
    '<div class="btnrow">' + (r.maaf ? '' : `<button type="button" class="btn primary flex1" data-bkmaaf="${r.id}">Maafkan telat</button>`) +
    (r.foto ? `<button type="button" class="btn flex1" data-bkfoto="${r.id}">${svg('camera', 16)}Lihat foto</button>` : '') + '</div></article>';
}
function skBukti() { const k = `<div class="person" aria-hidden="true">${pgSk('60%', 17)}${pgSk('85%', 13)}${pgSk('100%', 40, 10)}${pgSk('100%', 46, 12)}</div>`; return SK_N + skNav() + `<div class="grid2" style="margin-top:12px">${k + k}</div>`; }
function gambar() {
  if (A.page !== 'rekap' || R.tab !== 'bukti' || !el) return;
  const D = B.data;
  if (!D) { el.innerHTML = tabs() + (B.err ? `<div class="empty">${esc(B.err)}<br><button class="btn sm" data-bkretry="1" style="margin-top:10px">Coba lagi</button></div>` : skBukti()); return; }
  const maaf = D.baris.filter(r => r.maaf).length, f = D.baris.filter(r => B.f === 'semua' || (B.f === 'perlu' ? !r.maaf : r.maaf));
  const sub = D.tgl === D.hariIni ? 'Hari ini' : (D.tgl === ymdAdd(D.hariIni, -1) ? 'Kemarin' : '');
  el.innerHTML = tabs() + `<div class="wk-nav"><button type="button" data-bkn="-1" aria-label="Hari sebelumnya">${svg('chevl', 26)}</button><div><b>${esc(fmtTgl(D.tgl))}</b><small>${esc([sub, D.perlu ? D.perlu + ' perlu dicek' : 'Tidak ada yang perlu dicek'].filter(Boolean).join(' · '))}</small></div><button type="button" data-bkn="1" aria-label="Hari berikutnya"${D.tgl >= D.hariIni ? ' disabled' : ''}>${svg('chev', 26)}</button></div>` +
    '<p class="cap" style="margin:10px 2px">Staf di sini tercatat telat, padahal sudah mencoba absen lebih awal tapi gagal. Cek sebabnya, lalu maafkan bila memang bukan salah staf.</p>' +
    '<div class="chips">' + [['perlu', 'Perlu dicek (' + D.perlu + ')'], ['maaf', 'Sudah dimaafkan (' + maaf + ')'], ['semua', 'Semua (' + D.baris.length + ')']].map(c => `<button class="chip" data-bkf="${c[0]}" aria-pressed="${B.f === c[0]}">${c[1]}</button>`).join('') + '</div>' +
    (f.length ? '<div class="grid2">' + f.map(kartu).join('') + '</div>' : `<div class="empty">${B.f === 'perlu' ? 'Tidak ada yang perlu dicek pada tanggal ini.' : 'Tidak ada data pada pilihan ini.'}</div>`);
}

async function ubah(id, batal, btn) {
  const r = B.data?.baris.find(x => x.id === id); if (!r) return;
  const kirim = async () => {
    try {
      await call('maafkan', { p_id: id, p_batal: batal });
      await muat(); jmlT = 0; jumlah();
      toast(batal ? 'Maaf dibatalkan\n' + r.n + ' kembali tercatat telat ' + r.telat + ' menit.' : 'Telat dimaafkan\n' + r.n + ' dianggap tepat waktu. Jam masuk asli (' + r.masuk + ') tetap tercatat.', batal ? 'warn' : '');
    } catch (e) { if (S.tok) dlg({ kind: 'err', title: 'Belum tersimpan', text: e.pesan || 'Coba lagi sebentar lagi.', btns: [{ t: 'Tutup', primary: true }] }); }
  };
  dlg(batal ? { kind: 'ask', title: 'Batalkan maaf untuk ' + r.n + '?', text: 'Staf ini akan kembali tercatat telat ' + r.telat + ' menit.', btns: [{ t: 'Tidak' }, { t: 'Ya, batalkan', primary: true, fn: kirim }] }
    : { kind: 'ask', title: 'Maafkan telat ' + r.n + '?', text: 'Mencoba ' + r.mencoba + ', tercatat masuk ' + r.masuk + '. Staf dianggap tepat waktu di semua laporan. Bisa dibatalkan nanti.', btns: [{ t: 'Batal' }, { t: 'Ya, maafkan', primary: true, fn: kirim }] });
}

// true = klik sudah ditangani di sini
export function klik(e) {
  if (e.target.closest('[data-bkretry]')) { muat(B.tgl); return true; }
  const n = e.target.closest('[data-bkn]');
  if (n) { if (!n.disabled) muat(ymdAdd(B.data ? B.data.tgl : (B.tgl || A.tgl || new Date().toISOString().slice(0, 10)), +n.dataset.bkn)); return true; }
  const f = e.target.closest('[data-bkf]'); if (f) { B.f = f.dataset.bkf; gambar(); return true; }
  const m = e.target.closest('[data-bkmaaf]'); if (m) { ubah(m.dataset.bkmaaf, false, m); return true; }
  const bt = e.target.closest('[data-bkbatal]'); if (bt) { ubah(bt.dataset.bkbatal, true, bt); return true; }
  const ft = e.target.closest('[data-bkfoto]'); if (ft) { lihat(ft.dataset.bkfoto, 'masuk'); return true; }
  return false;
}
