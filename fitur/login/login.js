// FITUR LOGIN · masuk (nama + PIN 6 angka), ganti PIN, pasang admin pertama (?pasang).
import { $, esc, toast, sambilMuat, call, panggil, setSesi, buka, S } from '../../js/inti.js';

const LOGO = `<div class="logo" aria-hidden="true">AV</div>`;
const pad = () => `<div class="dots">${'<i></i>'.repeat(6)}</div><div class="keys">${[1,2,3,4,5,6,7,8,9,'',0,'⌫'].map(k =>
  k === '' ? '<span></span>' : `<button type="button" data-k="${k}" aria-label="${k === '⌫' ? 'Hapus' : k}">${k}</button>`).join('')}</div>`;

// Papan angka: memanggil selesai(pin) saat 6 angka terisi.
function pasangPad(el, selesai) {
  let pin = '', sibuk = false;
  const gambar = () => el.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('isi', i < pin.length));
  const kunci = v => { sibuk = v; el.querySelector('.keys').classList.toggle('mati', v); };
  el.querySelector('.keys').onclick = async e => {
    const k = e.target.closest('button')?.dataset.k; if (k == null || sibuk) return;
    pin = k === '⌫' ? pin.slice(0, -1) : (pin + k).slice(0, 6); gambar();
    if (pin.length === 6) { kunci(true); try { await selesai(pin); } finally { pin = ''; gambar(); kunci(false); } }
  };
}
const pesan = (el, t, jenis = 'err') => { const p = el.querySelector('.pesan'); p.className = 'pesan ' + jenis; p.textContent = t; };

export function tampil(el, mode, wajib) {
  if (mode === 'ganti') return ganti(el, wajib);
  if (mode === 'pasang') return pasang(el);
  el.innerHTML = `<section class="kartu masuk">${LOGO}<h1>ABSEN VIJAYA</h1><p class="sub">Silakan masuk untuk mulai absen.</p>
    <form id="f1"><label>Nama pengguna<input id="u" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" required></label>
    <button class="btn utama">Lanjut</button></form>
    <div id="f2" hidden><p class="siapa">Masuk sebagai <b id="nm"></b> <button type="button" class="link" id="gantiU">Bukan saya? Ganti</button></p>
    <p class="sub">Masukkan kode rahasia 6 angka.</p>${pad()}</div>
    <p class="pesan" role="status"></p><p class="catatan">Akun dikunci 15 menit setelah 3 kali salah.</p></section>`;
  const f1 = $('#f1', el), f2 = $('#f2', el);
  f1.onsubmit = e => { e.preventDefault(); const u = $('#u', el).value.trim().toLowerCase();
    if (!/^[a-z0-9._]{3,24}$/.test(u)) return pesan(el, 'Nama pengguna 3-24 huruf kecil atau angka, tanpa spasi.');
    $('#nm', el).textContent = u; f1.hidden = true; f2.hidden = false; pesan(el, ''); };
  $('#gantiU', el).onclick = () => { f2.hidden = true; f1.hidden = false; $('#u', el).focus(); };
  pasangPad(f2, async pin => {
    pesan(el, 'Memeriksa kode…', 'info');
    try {
      const d = await panggil('masuk', { p_username: $('#u', el).value.trim().toLowerCase(), p_pin: pin });
      setSesi(d.token, d.user); pesan(el, '');
      if (d.wajibGanti) return ganti(el, true);
      toast('Berhasil masuk\nSelamat datang, ' + d.user.nama + '.'); buka('beranda');
    } catch (e) { pesan(el, e.pesan); }
  });
  $('#u', el).focus();
}

// Ganti PIN: kode lama (kecuali kode sementara), lalu kode baru 2 kali.
function ganti(el, wajib) {
  el.innerHTML = `<section class="kartu masuk">${LOGO}<h1>Buat kode baru</h1><p class="sub" id="lang"></p>${pad()}
    <p class="pesan" role="status"></p><button class="link" id="batal" type="button">Nanti saja, kembali</button></section>`;
  let tahap = 0, lama = '', baru = '';
  const judul = ['Masukkan kode lama Anda.', 'Pilih 6 angka baru yang mudah Anda ingat.', 'Ulangi kode baru sekali lagi.'];
  // Kode sementara dari admin: tidak perlu kode lama, dan tidak bisa dibatalkan.
  if (wajib) { tahap = 1; $('#batal', el).hidden = true; }
  $('#lang', el).textContent = (wajib ? 'Kode sementara hanya berlaku sekali. ' : '') + judul[tahap];
  $('#batal', el).onclick = () => buka('beranda');
  pasangPad(el.querySelector('.kartu'), async pin => {
    if (tahap === 0) { lama = pin; tahap = 1; }
    else if (tahap === 1) { baru = pin; tahap = 2; }
    else if (pin !== baru) { tahap = 1; pesan(el, 'Kode tidak sama. Ulangi dari kode baru.'); }
    else {
      pesan(el, 'Menyimpan kode baru…', 'info');
      try { await call('ganti_pin', { p_lama: lama, p_baru: baru }); toast('Kode berhasil diganti\nGunakan kode baru saat masuk berikutnya.'); return buka('beranda'); }
      catch (e) { pesan(el, e.pesan); tahap = e.kode === 'LOGIN' ? 0 : 1; }
    }
    if (tahap < 3) $('#lang', el).textContent = judul[tahap];
  });
}

// Pasang admin pertama (sekali saja, pakai kode pasang dari hasil SQL).
function pasang(el) {
  el.innerHTML = `<section class="kartu masuk">${LOGO}<h1>Pasang admin pertama</h1>
    <p class="sub">Hanya dipakai sekali. Kode pasang ada di hasil SQL Supabase.</p>
    <form id="fp"><label>Kode pasang<input id="k" autocomplete="off" maxlength="12" required></label>
    <label>Nama lengkap<input id="n" maxlength="60" required></label>
    <label>Nama pengguna<input id="u" autocapitalize="none" spellcheck="false" maxlength="24" required></label>
    <label>Kode rahasia 6 angka<input id="p" type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" required></label>
    <button class="btn utama" id="ok">Buat admin</button></form><p class="pesan" role="status"></p></section>`;
  $('#fp', el).onsubmit = e => { e.preventDefault();
    sambilMuat($('#ok', el), 'Membuat admin…', async () => {
      try {
        await panggil('pasang_admin', { p_kode: $('#k', el).value, p_username: $('#u', el).value, p_nama: $('#n', el).value, p_pin: $('#p', el).value });
        toast('Admin berhasil dibuat\nSilakan masuk.'); history.replaceState(null, '', location.pathname); tampil(el);
      } catch (x) { pesan(el, x.pesan); }
    }); };
}
