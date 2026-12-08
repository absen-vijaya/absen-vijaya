// INTI · Kerangka aplikasi: status, layar, toast, loading tombol, buka fitur, panggil server bertiket.
// Fitur TIDAK saling panggil langsung; semua lewat fungsi di file ini.
import { panggil } from './data.js';
import { CONFIG } from './config.js';

export const S = { tok: null, user: null };
const fitur = {};                                   // kode fitur yang sudah dimuat (sekali saja)
export const $ = (q, el = document) => el.querySelector(q);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Simpan tiket di HP (hanya tiket acak, bukan PIN). Penyimpanan diblokir = tetap jalan selama halaman terbuka.
const simpan = { get: () => { try { return localStorage.getItem('av_tok'); } catch (e) { return null; } },
  set: v => { try { v ? localStorage.setItem('av_tok', v) : localStorage.removeItem('av_tok'); } catch (e) { /* abaikan */ } } };
export function setSesi(tok, user) { S.tok = tok; S.user = user; simpan.set(tok); }

export function toast(teks, jenis = '') {
  const t = $('#toast'), [judul, ...isi] = String(teks).split('\n');
  t.className = 'show ' + jenis; t.innerHTML = `<b>${esc(judul)}</b>${isi.length ? `<span>${esc(isi.join(' '))}</span>` : ''}`;
  clearTimeout(t._h); t._h = setTimeout(() => (t.className = ''), jenis === 'err' ? 6000 : 3500);
}

// Tombol aksi: nonaktif + putaran + kalimat proses, selalu kembali normal (berhasil atau gagal).
export async function sambilMuat(btn, teks, kerja) {
  if (btn.disabled) return;
  const asli = btn.innerHTML; btn.disabled = true; btn.innerHTML = `<span class="spin"></span>${esc(teks)}`;
  const lama = setTimeout(() => { btn.innerHTML = `<span class="spin"></span>Masih diproses, tunggu sebentar…`; }, 8000);
  try { return await kerja(); } finally { clearTimeout(lama); btn.disabled = false; btn.innerHTML = asli; }
}

// Panggil server dengan tiket masuk. Sesi habis = kembali ke layar masuk.
export async function call(fn, args = {}) {
  try { return await panggil(fn, { p_token: S.tok, ...args }); }
  catch (e) { if (e.kode === 'SESI') { setSesi(null, null); toast('Sesi habis\nSilakan masuk lagi.', 'warn'); buka('login'); } throw e; }
}
export { panggil };

// Buka fitur: kode fitur diambil saat pertama dibuka, lalu disimpan.
export async function buka(nama, ...arg) {
  const peta = { login: '../fitur/login/login.js', beranda: '../fitur/app/app.js' };   // beranda = kerangka aplikasi (tampilan lama)
  try { fitur[nama] ||= await import(peta[nama]); await gayaLama(nama === 'beranda'); }
  catch (e) { $('#layar').innerHTML = `<div class="muat">Halaman gagal dimuat. Periksa sinyal lalu muat ulang.<button class="btn" id="ulang">Muat ulang</button></div>`; $('#ulang').onclick = () => location.reload(); return; }
  return fitur[nama].tampil($('#layar'), ...arg);
}

// Gaya aplikasi lama (css/lama.css) hanya aktif setelah masuk; gaya inti dimatikan saat itu supaya tidak bertabrakan.
function gayaLama(nyala) {
  let l = document.getElementById('css-lama');
  document.getElementById('css-inti').disabled = nyala;
  if (nyala) document.getElementById('css-awal')?.remove();   // gambar Ippo pembuka hanya untuk layar awal & login
  if (!nyala) { if (l) l.disabled = true; $('#layar').className = ''; return; }
  if (l) { l.disabled = false; return; }
  l = Object.assign(document.createElement('link'), { id: 'css-lama', rel: 'stylesheet', href: 'css/lama.css?v=' + CONFIG.VERSI });
  document.head.append(l);
  return new Promise(ok => { l.onload = l.onerror = ok; setTimeout(ok, 5000); });   // tunggu gaya siap supaya tidak berkedip
}

// Pasang service worker (agar bisa dipasang seperti aplikasi). Gagal = aplikasi tetap jalan biasa.
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

// Mulai
(async () => {
  if (new URLSearchParams(location.search).has('pasang')) return buka('login', 'pasang');
  const tok = simpan.get();
  if (!tok) return buka('login');
  try {
    S.tok = tok; const d = await panggil('saya', { p_token: tok });
    setSesi(tok, d.user);
    d.wajibGanti ? buka('login', 'ganti', true) : buka('beranda');
  } catch (e) {
    if (e.kode === 'SESI') { setSesi(null, null); return buka('login'); }
    $('#layar').innerHTML = `<div class="muat">${esc(e.pesan)}<button class="btn" id="ulang">Coba lagi</button></div>`;
    $('#ulang').onclick = () => location.reload();
  }
})();
