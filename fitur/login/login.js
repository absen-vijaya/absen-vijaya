// FITUR LOGIN · panggung video Ippo (sapa/cek/gong/salah) + panel kaca.
// Masuk (nama + PIN 6 angka), ganti PIN, pasang admin pertama (?pasang).
// HP tegak: 2 langkah (nama, lalu PIN). Miring/laptop: nama + PIN sekaligus. Laptop bisa ketik angka di keyboard.
import { $, toast, sambilMuat, call, panggil, setSesi, buka } from '../../js/inti.js';
import { CONFIG } from '../../js/config.js';
// Siapkan kode & gaya aplikasi di belakang layar, supaya setelah gong langsung tampil (tidak tertahan di gambar gong).
let disiapkan = false;
function siapkanAplikasi() {
  if (disiapkan) return; disiapkan = true;
  import('../app/app.js').catch(() => { disiapkan = false; });
  document.head.append(Object.assign(document.createElement('link'), { rel: 'prefetch', as: 'style', href: 'css/lama.css?v=' + CONFIG.VERSI }));
}

const miring = () => matchMedia('(orientation:landscape)').matches;
let root, arah, ulang, nama = '', akhirVid;

// ---------- panggung video ----------
function siapkan(el) {
  if (!document.querySelector('link[data-lg]')) document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="fitur/login/login.css?v=1.1.1" data-lg>');
  el.innerHTML = '<div class="lg"><div class="lg-bg"></div><div class="lg-v"></div><section class="lg-p" id="lgp" aria-live="polite"></section></div>';
  root = el.firstChild; arah = null; isiVideo();
  removeEventListener('resize', ubahUkuran); addEventListener('resize', ubahUkuran);
  removeEventListener('keydown', ketik); addEventListener('keydown', ketik);
  return $('#lgp', root);
}
function isiVideo() {
  const o = miring() ? 'l' : 'p'; if (arah === o) return; arah = o;
  // Bertahap supaya HP tidak berebut sinyal: sapa dulu; cek & gong setelah sapa siap; salah terakhir. Lalu kode aplikasi disiapkan.
  $('.lg-v', root).innerHTML = ['sapa', 'cek', 'gong', 'salah'].map(n => n === 'sapa'
    ? `<video data-n="sapa" muted playsinline preload="auto" poster="video/sapa_${o}.jpg" src="video/sapa_${o}.mp4"></video>`
    : `<video data-n="${n}" muted playsinline preload="none" data-src="video/${n}_${o}.mp4" data-poster="video/${n}_${o}.jpg"></video>`).join('');
  $('.lg-bg', root).style.backgroundImage = `url(video/sapa_${o}.jpg)`;
  putar('sapa');
  const v = $('.lg-v video[data-n="sapa"]', root); let lanjut = false;
  const muat = () => { if (lanjut || arah !== o) return; lanjut = true; muatVideo(['cek', 'gong']); setTimeout(() => { muatVideo(['salah']); siapkanAplikasi(); }, 1500); };
  v.addEventListener('canplaythrough', muat, { once: true }); setTimeout(muat, 2500);
}
function muatVideo(daftar) {
  daftar.forEach(n => { const v = root?.querySelector(`.lg-v video[data-n="${n}"]`); if (!v || v.src) return;
    v.poster = v.dataset.poster; v.preload = 'auto'; v.src = v.dataset.src; v.load(); });
}
// Putar satu adegan. cek diulang terus selama menunggu server; lainnya berhenti di gambar terakhir.
function putar(n, lalu) {
  clearTimeout(akhirVid);
  root?.querySelectorAll('.lg-v video').forEach(v => {
    const ini = v.dataset.n === n; v.classList.toggle('on', ini); v.onended = null;
    if (!ini) return v.pause();
    v.muted = true; v.loop = n === 'cek'; try { v.currentTime = 0; } catch (e) { /* belum siap */ }
    v.play().catch(() => {});
    if (lalu) { let sudah = false; const go = () => { if (!sudah) { sudah = true; lalu(); } };
      v.onended = go; akhirVid = setTimeout(go, 4500); }        // cadangan bila video gagal diputar
  });
}
function ubahUkuran() {
  if (!root?.isConnected) { removeEventListener('resize', ubahUkuran); removeEventListener('keydown', ketik); return; }
  const lama = arah; isiVideo(); atur(); if (lama !== arah && ulang) ulang();
}
// Miring: panel di kanan garis emas, berakhir sebelum meja (posisi dihitung dari gambar video 1920x1080).
function atur() {
  const p = $('#lgp', root), vs = root.querySelectorAll('.lg-v video'); if (!p) return;
  p.removeAttribute('style'); vs.forEach(v => v.removeAttribute('style')); root.classList.remove('lebar'); if (!miring()) return;
  const W = innerWidth, H = innerHeight, m = Math.max(16, W * .025);
  // Layar lebih lebar dari 16:9 (laptop): video utuh setinggi layar (papan nama & meja tidak terpotong), sisa kanan diisi latar marmer buram.
  const lebarSekali = W / H > 16 / 9; root.classList.toggle('lebar', lebarSekali);
  const k = lebarSekali ? H / 1080 : Math.max(W / 1920, H / 1080), oy = (H - 1080 * k) / 2;
  const atas = Math.max(m, oy + m), bawah = Math.max(atas + 260, H < 520 || $('#fp', p) ? H - m : Math.min(H - m, oy + 1080 * k * .852 - m));  // HP miring: panel setinggi layar
  // Layar kurang lebar (iPad 4:3): geser video ke kiri (maks 12%, hanya buang tepi kiri) supaya panel tetap di kanan garis emas.
  let garis = 1920 * k * .524; const geser = lebarSekali ? 0 : Math.min(Math.max(0, 300 + 2 * m - (W - garis)), 1920 * k * .12);
  if (geser) { garis -= geser; vs.forEach(v => (v.style.objectPosition = `${-geser}px center`)); }
  const kiri = garis + m, lebar = Math.max(240, Math.min(W - m - kiri, 460));
  Object.assign(p.style, { left: kiri + (W - m - kiri - lebar) / 2 + 'px', width: lebar + 'px', top: atas + 'px', height: Math.min(bawah, H - m) - atas + 'px' });
}

// ---------- papan angka (layar + keyboard) ----------
// Tombol bulat seperti aplikasi lama: ⌫ kiri bawah, ✓ (masuk) kanan bawah, aktif setelah 6 angka.
const pad = () => `<div class="dots">${'<i></i>'.repeat(6)}</div><p class="lg-st" role="status"></p><div class="keys">${[1,2,3,4,5,6,7,8,9].map(k =>
  `<button type="button" data-k="${k}">${k}</button>`).join('')}<button type="button" class="hapus" data-k="⌫" aria-label="Hapus angka terakhir">⌫</button><button type="button" data-k="0">0</button><button type="button" class="go" data-k="ok" aria-label="Masuk" disabled>✓</button></div>`;
let tekan = null;                                         // papan aktif, dipakai juga oleh keyboard
function pasangPad(el, selesai) {
  let pin = '', sibuk = false;
  const gambar = () => { el.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('isi', i < pin.length)); el.querySelector('.go').disabled = pin.length < 6; };
  const kunci = v => { sibuk = v; el.querySelector('.keys').classList.toggle('mati', v); };
  tekan = async k => {
    if (sibuk) return;
    if (k === 'ok') { if (pin.length < 6) return; kunci(true); try { await selesai(pin); } finally { pin = ''; gambar(); kunci(false); } return; }
    pin = k === '⌫' ? pin.slice(0, -1) : (pin + k).slice(0, 6); gambar();
  };
  gambar();
  el.querySelector('.keys').onclick = e => { const k = e.target.closest('button')?.dataset.k; if (k != null) tekan(k); };
}
function ketik(e) {
  if (!tekan || !root?.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.activeElement?.tagName === 'INPUT') { if (e.key === 'Enter' && miring() && $('#u', root)) { e.preventDefault(); document.activeElement.blur(); } return; }
  if (/^[0-9]$/.test(e.key)) { e.preventDefault(); tekan(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); tekan('⌫'); }
  else if (e.key === 'Enter') { e.preventDefault(); tekan('ok'); }
}
const st = (t, err) => { const p = $('.lg-st', root); if (p) { p.textContent = t; p.classList.toggle('err', !!err); } };
const goyang = () => { const d = $('.dots', root); if (d) { d.classList.remove('goyang'); void d.offsetWidth; d.classList.add('goyang'); } };
const panel = tampak => $('#lgp', root)?.classList.toggle('hilang', !tampak);   // PIN benar: panel hilang, adegan gong tampil utuh
const sapa = () => { const j = new Date().getHours(); return `Selamat ${j < 11 ? 'pagi' : j < 15 ? 'siang' : j < 18 ? 'sore' : 'malam'}, silakan absen.`; };
const cekNama = u => /^[a-z0-9._]{3,24}$/.test(u);

// ---------- masuk ----------
export function tampil(el, mode, wajib) {
  const p = siapkan(el);
  if (mode === 'ganti') return ganti(p, wajib);
  if (mode === 'pasang') return pasang(p);
  ulang = () => masuk($('#lgp', root)); masuk(p);
}
function masuk(p, langkah2) {
  tekan = null; putar('sapa');
  const kepala = `<h1>ABSEN VIJAYA</h1><p class="sub">${sapa()}</p>`;
  const isian = `<input id="u" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" placeholder="Nama pengguna" aria-label="Nama pengguna">`;
  if (miring()) p.innerHTML = kepala + isian + pad();
  else if (!langkah2) p.innerHTML = kepala + `<form id="f1">${isian}<p class="lg-st" role="status"></p><button class="btn">Lanjut</button></form>`;
  else p.innerHTML = `<div class="lg-who"><span id="nm"></span><button type="button" id="bukan">Bukan saya? Ganti</button></div>` + pad();
  atur();
  const u = $('#u', p); if (u) { u.value = nama; u.oninput = () => (nama = u.value.trim().toLowerCase()); }
  if (!miring() && !langkah2) {
    $('#f1', p).onsubmit = e => { e.preventDefault(); nama = u.value.trim().toLowerCase();
      if (!cekNama(nama)) return st('Nama pengguna 3–24 huruf kecil atau angka, tanpa spasi.', 1);
      masuk(p, true); };
    return u.focus();
  }
  if (langkah2) { $('#nm', p).textContent = nama; $('#bukan', p).onclick = () => masuk(p); st('Ketik 6 angka, lalu tekan ✓'); }
  else {  // miring/laptop: Enter atau Tab di kolom nama = pindah ke PIN, angka berikutnya langsung masuk PIN
    const ket = () => st(document.activeElement === u ? 'Ketik nama, lalu tekan Enter' : 'Ketik 6 angka, lalu tekan ✓');
    u.onfocus = u.onblur = () => setTimeout(ket); u.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); u.blur(); } };
    nama ? ket() : u.focus(); }
  pasangPad(p, async pin => {
    if (!cekNama(nama)) { st('Isi dulu nama pengguna yang benar.', 1); return u?.focus(); }
    st('Ippo sedang memeriksa kode…'); muatVideo(['cek', 'gong', 'salah']); siapkanAplikasi(); putar('cek');
    try {
      const d = await panggil('masuk', { p_username: nama, p_pin: pin });
      setSesi(d.token, d.user); st('Kode benar!'); panel(false);
      await new Promise(r => putar('gong', r));
      if (d.wajibGanti) { panel(true); return ganti(p, true); }
      buka('beranda', { sambut: '' });
    } catch (e) { st(e.pesan || 'Gagal masuk. Coba lagi.', 1); goyang(); putar('salah', () => putar('sapa')); }
  });
}

// ---------- ganti PIN: kode lama (kecuali kode sementara), lalu kode baru 2 kali ----------
function ganti(p, wajib) {
  ulang = null; putar('sapa');
  p.innerHTML = `<h1>BUAT KODE BARU</h1><p class="sub" id="lang"></p>${pad()}<button class="link" id="batal" type="button">Nanti saja, kembali</button>`;
  atur();
  const judul = ['Masukkan kode lama.', 'Pilih 6 angka baru yang mudah diingat.', 'Ulangi kode baru sekali lagi.'];
  let tahap = wajib ? 1 : 0, lama = '', baru = '';
  if (wajib) $('#batal', p).hidden = true;              // kode sementara dari admin wajib diganti
  const tulis = () => ($('#lang', p).textContent = (wajib && tahap === 1 ? 'Kode sementara hanya berlaku sekali. ' : '') + judul[tahap]);
  tulis(); $('#batal', p).onclick = () => buka('beranda');
  pasangPad(p, async pin => {
    st('');
    if (tahap === 0) { lama = pin; tahap = 1; }
    else if (tahap === 1) { baru = pin; tahap = 2; }
    else if (pin !== baru) { tahap = 1; st('Kode tidak sama. Ulangi dari kode baru.', 1); goyang(); putar('salah', () => putar('sapa')); }
    else {
      st('Menyimpan kode baru…'); putar('cek');
      try { await call('ganti_pin', { p_lama: lama, p_baru: baru }); panel(false); await new Promise(r => putar('gong', r));
        return buka('beranda', { sambut: 'Kode berhasil diganti. Pakai kode baru saat masuk berikutnya. Selamat bekerja.' }); }
      catch (e) { st(e.pesan || 'Gagal menyimpan. Coba lagi.', 1); goyang(); tahap = e.kode === 'LOGIN' ? 0 : 1; putar('salah', () => putar('sapa')); }
    }
    tulis();
  });
}

// ---------- pasang admin pertama (sekali saja, kode pasang dari hasil SQL) ----------
function pasang(p) {
  ulang = null; tekan = null;
  p.innerHTML = `<h1>PASANG ADMIN</h1><p class="sub">Hanya sekali. Kode pasang ada di hasil SQL Supabase.</p>
    <form id="fp"><label>Kode pasang<input id="k" autocomplete="off" maxlength="12" required></label>
    <label>Nama lengkap<input id="n" maxlength="60" required></label>
    <label>Nama pengguna<input id="u" autocapitalize="none" spellcheck="false" maxlength="24" required></label>
    <label>Kode rahasia 6 angka<input id="p" type="password" inputmode="numeric" pattern="\\d{6}" maxlength="6" required></label>
    <p class="lg-st" role="status"></p><button class="btn" id="ok">Buat admin</button></form>`;
  atur();
  $('#fp', p).onsubmit = e => { e.preventDefault();
    sambilMuat($('#ok', p), 'Membuat admin…', async () => {
      try {
        await panggil('pasang_admin', { p_kode: $('#k', p).value, p_username: $('#u', p).value, p_nama: $('#n', p).value, p_pin: $('#p', p).value });
        toast('Admin berhasil dibuat\nSilakan masuk.'); history.replaceState(null, '', location.pathname); ulang = () => masuk($('#lgp', root)); masuk(p);
      } catch (x) { st(x.pesan || 'Gagal membuat admin.', 1); }
    }); };
}
