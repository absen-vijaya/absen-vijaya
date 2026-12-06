// FITUR BERANDA · sementara (tahap 1): sapaan, ganti kode, keluar. Tombol absen menyusul di tahap 3.
import { $, esc, toast, sambilMuat, call, setSesi, buka, S } from '../../js/inti.js';

export function tampil(el) {
  const u = S.user || {};
  el.innerHTML = `<section class="kartu"><div class="logo" aria-hidden="true">AV</div>
    <h1>Halo, ${esc(u.nama)}</h1><p class="sub">${u.peran === 'admin' ? 'Admin' : 'Staff'} · @${esc(u.u)}</p>
    <p class="catatan">Aplikasi versi baru sedang dibangun. Menu absen menyusul.</p>
    <button class="btn" id="gk">Ganti kode rahasia</button><button class="btn" id="out">Keluar</button></section>`;
  $('#gk', el).onclick = () => buka('login', 'ganti');
  $('#out', el).onclick = e => sambilMuat(e.currentTarget, 'Keluar…', async () => {
    try { await call('keluar'); } catch (x) { /* tetap keluar di HP ini */ }
    setSesi(null, null); toast('Sudah keluar'); buka('login');
  });
}
