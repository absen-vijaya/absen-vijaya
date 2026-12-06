// FITUR REKAP · tab FOTO (Cek Foto): selfie masuk & pulang berdampingan; yang bertanda "perlu dicek" di atas.
// Tanda hanya petunjuk, bukan bukti kecurangan. Foto kecil diambil saat kartunya hampir terlihat: rombongan pertama 4, lalu 10; 2 rombongan bersamaan.
// Foto yang sudah tampil disimpan selama halaman terbuka: pindah tab lalu kembali tidak mengambil ulang.
import { S, call } from '../../js/inti.js';
import { $$, esc, svg, A, ymdAdd } from '../../js/ui.js';
import { R, tabs, fmtTgl, pgSk, skNav, SK_N, ambilFoto } from './bersama.js';
import { merah, hbButuh } from '../../js/hb.js';

const F = { data: null, tgl: '', err: '', src: {}, pend: {}, t: 0 };
let el = null, lihat = null, obs = null;
const Q = []; let jalan = 0, awal = true;   // awal: rombongan pertama kecil (4) supaya foto teratas cepat tampil
export const pasang = (e, fnLihat) => { el = e; lihat = fnLihat; };
export function buka() { gambar(); if (!F.data || Date.now() - F.t > 120000) muat(); }

export async function muat(tgl) {
  let ok = true;
  if (tgl !== undefined) { F.tgl = tgl; F.data = null; F.src = {}; F.pend = {}; Q.length = 0; awal = true; }
  Object.keys(F.src).forEach(k => { if (F.src[k] === 'x') delete F.src[k]; });   // yang gagal dicoba lagi
  F.err = ''; if (!F.data) gambar();
  try { F.data = await call('cek_foto', { p_tgl: F.tgl || '' }); F.tgl = F.data.tgl; F.t = Date.now(); }
  catch (e) { ok = false; if (!F.data) F.err = e.pesan || 'Cek Foto belum bisa dimuat.'; }
  gambar(); return ok;
}

function kotak(r, j) {
  const ada = j === 'masuk' ? r.fm : r.fp, jam = j === 'masuk' ? r.masuk : r.pulang, fk = r.id + ':' + j, lab = j === 'masuk' ? 'MASUK' : 'PULANG';
  const head = `<div class="ftl"><b>${lab}</b><span class="mono">${esc(jam || '--:--')}</span></div>`;
  if (ada) {
    const s = F.src[fk], isi = s && s !== 'x' ? `<img alt="Selfie" src="${s}">` : (s === 'x' ? '<span class="ftm">Foto tidak bisa dimuat</span>' : '<span class="spin"></span>');
    return `<div class="ftbox">${head}<button type="button" class="fthumb" data-fk="${esc(fk)}" data-fz="${esc(fk)}" aria-label="Perbesar selfie ${lab.toLowerCase()} ${esc(r.n)}">${isi}</button></div>`;
  }
  const why = j === 'masuk' ? (r.kor ? 'Koreksi admin, tanpa foto' : 'Tidak ada foto') : (!jam ? 'Belum pulang' : (r.auto ? 'Pulang otomatis, tanpa foto' : (r.kor ? 'Koreksi admin, tanpa foto' : 'Tidak ada foto')));
  return `<div class="ftbox">${head}<div class="fthumb none"><span class="ftm">${why}</span></div></div>`;
}
function kartu(r) {
  const w = r.tanda.length > 0;
  return `<article class="ftcard${w ? ' warn' : ''}"><div class="fth"><b>${esc(r.n)}</b><span class="badges">${w ? `<span class="badge warn">${svg('warn', 14)}Perlu dicek</span>` : ''}${r.kor ? '<span class="badge info">Koreksi Admin</span>' : ''}${r.auto ? '<span class="badge info">Pulang Otomatis</span>' : ''}</span></div>` +
    `<div class="ftrow">${kotak(r, 'masuk')}${kotak(r, 'pulang')}</div>` +
    (w ? '<ul class="ftwhy">' + r.tanda.map(t => `<li>${svg('warn', 15)}<span>${esc(t)}</span></li>`).join('') + '</ul>' : `<div class="ftok">${svg('checkc', 16)}Tidak ada tanda</div>`) + '</article>';
}
function skFoto() {
  const box = `<div class="ftbox"><div class="ftl">${pgSk('50px', 13)}${pgSk('40px', 15)}</div><span class="gsk fthumb" style="cursor:default"></span></div>`;
  const k = `<article class="ftcard" aria-hidden="true"><div class="fth">${pgSk('45%', 17)}</div><div class="ftrow">${box + box}</div>${pgSk('50%', 14)}</article>`;
  return SK_N + skNav() + `<div style="margin:10px 2px" aria-hidden="true">${pgSk('85%', 13)}</div><div class="ftlist">${k + k}</div>`;
}
function gambar() {
  if (A.page !== 'rekap' || R.tab !== 'foto' || !el) return;
  const D = F.data;
  if (!D) { el.innerHTML = tabs() + (F.err ? `<div class="empty">${esc(F.err)}<br><button class="btn sm" data-ftretry="1" style="margin-top:10px">Coba lagi</button></div>` : skFoto()); return; }
  const sub = D.tgl === D.hariIni ? 'Hari ini' : (D.tgl === ymdAdd(D.hariIni, -1) ? 'Kemarin' : '');
  hbButuh([D.tgl], gambar);
  const mf = merah(D.tgl), hbF = mf ? (mf.j === 'CB' ? 'Cuti bersama' : mf.s) : '';
  const ring = D.baris.length ? (D.perlu ? D.perlu + ' dari ' + D.baris.length + ' perlu dicek' : 'Tidak ada yang perlu dicek') : '';
  el.innerHTML = tabs() + `<div class="wk-nav"><button type="button" data-fn="-1" aria-label="Hari sebelumnya">${svg('chevl', 26)}</button><div><b>${esc(fmtTgl(D.tgl))}</b><small>${esc([sub, hbF, ring].filter(Boolean).join(' · '))}</small></div><button type="button" data-fn="1" aria-label="Hari berikutnya"${D.tgl >= D.hariIni ? ' disabled' : ''}>${svg('chev', 26)}</button></div>` +
    '<p class="cap" style="margin:10px 2px">Tanda hanya petunjuk untuk dicek, bukan bukti kecurangan. Ketuk foto untuk memperbesar.</p>' +
    (D.baris.length ? '<div class="ftlist">' + D.baris.map(kartu).join('') + '</div>' : '<div class="empty">Belum ada yang absen masuk pada tanggal ini.</div>');
  pantau();
}

/* ---------- foto kecil: diambil saat hampir terlihat ---------- */
function cat(fk) {
  const s = F.src[fk];
  $$('#p-rekap [data-fk]').forEach(x => { if (x.dataset.fk === fk) x.innerHTML = s && s !== 'x' ? `<img alt="Selfie" src="${s}">` : '<span class="ftm">Foto tidak bisa dimuat</span>'; });
}
function pantau() {
  const semua = $$('#p-rekap [data-fk]').filter(x => !F.src[x.dataset.fk] && !F.pend[x.dataset.fk]);
  obs?.disconnect();
  if (!window.IntersectionObserver) return ambil(semua);
  obs = new IntersectionObserver(en => { const ada = []; en.forEach(x => { if (x.isIntersecting) { obs.unobserve(x.target); ada.push(x.target); } }); if (ada.length) ambil(ada); }, { rootMargin: '400px 0px' });
  semua.forEach(x => obs.observe(x));
}
function ambil(list) {
  list.forEach(x => { const fk = x.dataset.fk; if (F.src[fk] || F.pend[fk]) return; F.pend[fk] = 1; Q.push(fk); });
  while (S.tok && jalan < 2 && Q.length) {
    const grup = Q.splice(0, awal ? 4 : 10), tgl = F.tgl; jalan++; awal = false;
    ambilFoto(grup.map(fk => { const [id, j] = fk.split(':'); return { id, j }; }), true)
      .then(d => grup.forEach(fk => { if (F.tgl === tgl) F.src[fk] = d[fk] || 'x'; }), () => grup.forEach(fk => { if (F.tgl === tgl) F.src[fk] = 'x'; }))
      .then(() => { grup.forEach(fk => { delete F.pend[fk]; cat(fk); }); jalan--; ambil([]); });
  }
}

// true = klik sudah ditangani di sini
export function klik(e) {
  if (e.target.closest('[data-ftretry]')) { muat(F.tgl); return true; }
  const fn = e.target.closest('[data-fn]');
  if (fn) { if (!fn.disabled) muat(ymdAdd(F.data ? F.data.tgl : (F.tgl || A.tgl || new Date().toISOString().slice(0, 10)), +fn.dataset.fn)); return true; }
  const fz = e.target.closest('[data-fz]');
  if (fz) { const [id, j] = fz.dataset.fz.split(':'); lihat(id, j); return true; }
  return false;
}
