// FITUR REKAP · bagian bersama tab Rekap (tab aktif, kepala tab, kerangka loading, format tanggal, ambil foto).
// Hanya dipakai file di fitur/rekap/. Disalin dari aplikasi lama (JS_Rekap, JS_Riwayat, JS_Libur).
import { S, setSesi, buka } from '../../js/inti.js';
import { CONFIG } from '../../js/config.js';
import { pad, dow } from '../../js/ui.js';

export const R = { tab: 'hari' };
export const TAB = [['hari', 'HARI INI'], ['minggu', 'MINGGUAN'], ['foto', 'FOTO'], ['bintang', 'BINTANG']];
export const tabs = () => '<div class="tabs2" role="tablist">' + TAB.map(([k, t]) => `<button type="button" role="tab" data-rktab="${k}" aria-selected="${R.tab === k}">${t}</button>`).join('') + '</div>';

/* ---------- tanggal ---------- */
export const BLNP = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
export const HARI3 = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const HARIP = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
export const tp = t => { const p = t.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; };
export const tglPanjang = t => { const x = tp(t); return HARIP[dow(t)] + ', ' + x.d + ' ' + BLNP[x.m - 1]; };
const fDs = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTgl = t => { const p = String(t).split('-'); return fDs.format(new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]))).replace(/\./g, ''); };
export { pad };

/* ---------- kerangka loading (bentuk sama dengan isi asli, jadi tidak bergeser) ---------- */
export const pgSk = (w, h, r) => `<span class="gsk" style="width:${w};height:${h}px${r ? ';border-radius:' + r + 'px' : ''}"></span>`;
export const skIsi = (h, r) => `<span class="gsk" style="flex:1 1 0;min-width:0;height:${h}px;border-radius:${r}px"></span>`;
export const skBaris = a => `<div style="flex:1;min-width:0;display:flex;flex-direction:column;gap:6px">${pgSk(a[0], 16)}${pgSk(a[1], 13)}</div>`;
export const SK_N = '<span class="sr">Memuat…</span>';
export const skOrang = () => `<div class="person" aria-hidden="true"><div class="top"><div class="who" style="flex:1">${pgSk('42px', 42, 10)}${skBaris(['55%', '75%'])}</div>${pgSk('80px', 24, 6)}</div><div class="meta">${pgSk('55%', 14)}${pgSk('30%', 14)}</div></div>`;
export const skNav = () => `<div class="wk-nav" aria-hidden="true">${pgSk('52px', 52, 14)}<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px">${pgSk('70%', 17)}${pgSk('40%', 13)}</div>${pgSk('52px', 52, 14)}</div>`;

/* ---------- bangunkan server foto (Apps Script tidur bila lama tidak dipakai). Maks sekali per 4 menit, hasil diabaikan ---------- */
let bangun = 0;
export function bangunkanFoto() {
  if (Date.now() - bangun < 240000) return; bangun = Date.now();
  fetch(CONFIG.FOTO_URL, { mode: 'no-cors', cache: 'no-store' }).catch(() => {});
}

/* ---------- foto selfie lewat penerima foto (Apps Script). k = [{id, j}] maks 12. Hasil {"id:j": src | 'x'} ---------- */
export async function ambilFoto(k, kecil) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 60000); let r;
  try { r = await (await fetch(CONFIG.FOTO_URL, { method: 'POST', signal: ctl.signal, body: JSON.stringify({ aksi: 'lihat', tok: S.tok, k, kecil: !!kecil }) })).json(); }
  catch (e) { throw { kode: 'JARINGAN', pesan: 'Foto belum bisa dimuat. Periksa sinyal lalu coba lagi.' }; }
  finally { clearTimeout(t); }
  if (!r?.ok) { if (r?.kode === 'SESI' && S.tok) { setSesi(null, null); buka('login'); } throw { kode: r?.kode || 'FOTO', pesan: r?.pesan || 'Foto tidak bisa dimuat.' }; }
  return r.data;
}
