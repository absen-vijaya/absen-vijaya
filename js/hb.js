// INTI · Tanggal merah & WAJIB MASUK (dimuat per tahun dari server, dipakai semua menu). Disalin dari JS_Inti lama.
// Cara pakai fungsi di sini jangan diganti. hbButuh(tgls, ulang): pastikan tahunnya dimuat; bila ada yang baru, ulang() dipanggil.
import { call } from './inti.js';
import { esc, svg } from './ui.js';

export const HB = { th: {}, m: {}, wm: {}, pend: {}, gagal: {} };
export const merah = t => HB.m[t] || null;              // {n: nama lengkap, j: 'LN'|'CB', s: nama pendek}
export const wajibMasuk = t => !!HB.wm[t];
export const hbKelas = m => (m ? (m.j === 'CB' ? 'hb-cb' : 'hb-ln') : '');
export const hbJenis = m => (m && m.j === 'CB' ? 'Cuti bersama' : 'Libur nasional');
export const hbJenisW = (m, t) => hbJenis(m) + (wajibMasuk(t) ? ' · Ditutup admin' : '');
export const hbPendek = m => (m.j === 'CB' ? (String(m.n).replace(/^cuti bersama\s*/i, '') || '') : m.s);
export const wmBadge = () => '<span class="wmbadge">' + svg('lock', 13) + 'WAJIB MASUK</span>';

export function hbTahun(y) {
  y = +y; if (!y || HB.th[y] || HB.gagal[y]) return Promise.resolve(false);
  if (HB.pend[y]) return HB.pend[y];
  const ys = String(y);
  HB.pend[y] = call('tanggal_merah', { p_tahun: y }).then(d => {
    Object.keys(HB.m).forEach(k => { if (k.slice(0, 4) === ys) delete HB.m[k]; });
    Object.keys(HB.wm).forEach(k => { if (k.slice(0, 4) === ys) delete HB.wm[k]; });
    Object.assign(HB.m, d.merah || {}); Object.keys(d.wm || {}).forEach(k => (HB.wm[k] = 1));
    HB.th[y] = 1; return true;
  }, () => { HB.gagal[y] = 1; return false; }).then(r => { delete HB.pend[y]; return r; });
  return HB.pend[y];
}
export function hbButuh(tgls, ulang) {
  const ys = {}; (tgls || []).forEach(t => { if (t && /^\d{4}/.test(String(t))) ys[+String(t).slice(0, 4)] = 1; });
  const need = Object.keys(ys).filter(y => !HB.th[y] && !HB.gagal[y]);
  if (!need.length) return;
  Promise.all(need.map(hbTahun)).then(r => { if (r.some(Boolean) && ulang) ulang(); });
}
// Hasil simpan Jadwal Libur: perbarui tanda WAJIB MASUK di semua menu
export function hbTerapkan(r) { (r && r.wm || []).forEach(x => { if (x.wm) HB.wm[x.tgl] = 1; else delete HB.wm[x.tgl]; }); }
export function hbReset() { HB.th = {}; HB.m = {}; HB.wm = {}; HB.pend = {}; HB.gagal = {}; }

// Keterangan satu tanggal: jenis dan nama hari besarnya + label WAJIB MASUK
export function hbInfo(t, awal) {
  const m = merah(t), w = wajibMasuk(t); if (!m && !w) return '';
  return '<div class="hbinfo"><div class="hbtx"><small class="hbjenis">' + esc((awal || '') + (m ? hbJenis(m) + (w ? ' · Ditutup admin' : '') : 'Ditutup admin')) + '</small><b class="hbnama">' + (m ? esc(m.n) : 'Tanggal biasa') + '</b></div>' + (w ? wmBadge() : '') + '</div>';
}
// Label kecil di samping tanggal: "Libur nasional · Natal"
export function hbChip(t) {
  const m = merah(t); if (!m) return '';
  return '<span class="hbchip ' + hbKelas(m) + '">' + esc(hbJenisW(m, t)) + ' · ' + esc(m.j === 'CB' ? (String(m.n).replace(/^cuti bersama\s*/i, '') || 'Cuti bersama') : m.s) + '</span>';
}
