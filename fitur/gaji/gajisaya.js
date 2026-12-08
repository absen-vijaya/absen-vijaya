// FITUR GAJI SAYA (staf, hanya lihat) · sama dengan renderGajiSaya lama. Server (gaji_saya) hanya mengirim data milik staf ini.
import { S, call } from '../../js/inti.js';
import { $, ymdWib, nowMs } from '../../js/ui.js';
import { hbButuh } from '../../js/hb.js';
import { susun } from './hitung.js';
import { pgKartu, pgNav, pgSkKartu, pgRentang, pgErr, skel, fakeNav } from './kartu.js';

const G = { data: null, err: '', seq: 0, cache: {} };
let el = null, siapa = '';

export function buka(e) {
  el = e;
  if (siapa !== S.user?.u) { siapa = S.user?.u; Object.assign(G, { data: null, err: '', cache: {} }); }
  if (!el._gs) { el._gs = 1; el.addEventListener('click', klik); }
  gambar(); muat(G.data ? G.data.k : '');
}
export async function perbarui() { if (!(await muat(G.data ? G.data.k : ''))) throw {}; }

async function muat(k) {
  const q = ++G.seq;
  try { const d = susun(await call('gaji_saya', { p_k: k || '' }), false); if (q !== G.seq) return true; G.data = d; G.err = ''; G.cache[d.k] = d; }
  catch (e) { if (q !== G.seq) return false; G.err = e.pesan || 'Gaji belum bisa dimuat.'; gambar(); return false; }
  gambar(); return true;
}
function gambar() {
  if (!el) return;
  const d = G.data; let h = '<h1 class="gh1">Gaji Saya</h1>';
  if (!d) h += G.err ? pgErr(G.err, 'data-gsretry') : skel(pgNav(fakeNav(ymdWib(nowMs())), false)) + '<div class="gkartus" style="grid-template-columns:minmax(0,420px)">' + pgSkKartu({ k: ymdWib(nowMs()) }) + '</div>';
  else {
    hbButuh([d.mulai, d.k]);
    h += pgNav(d, false) + (d.kartu.length ? '<div class="gkartus" style="grid-template-columns:minmax(0,420px)">' + d.kartu.map(c => pgKartu(c, { rentang: pgRentang(d.k) })).join('') + '</div>' : '<div class="empty">Belum ada kartu gaji untuk periode ini.</div>');
  }
  el.innerHTML = h;
}
function klik(e) {
  const a = e.target.closest('[data-gnav]');
  if (a) { if (a.disabled) return; const k = a.dataset.gnav, c = G.cache[k]; G.data = c || null; G.err = ''; gambar(); if (c) $('.gjudul', el)?.classList.add('gsegar'); muat(k); return; }
  if (e.target.closest('[data-gsretry]')) muat('');
}
