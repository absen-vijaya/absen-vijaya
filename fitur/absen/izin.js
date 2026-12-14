// FITUR ABSEN · panduan menyalakan izin kamera/lokasi, sesuai jenis HP & browser (1.8.9).
// Aplikasi tidak bisa menyalakan izin sendiri (aturan HP), jadi staf dituntun langkah demi langkah.
import { esc, svg } from '../../js/ui.js';
import { IOS } from './keadaan.js';

function jenisHp() {
  const u = navigator.userAgent;
  if (IOS) return /CriOS/.test(u) ? 'ios-chrome' : 'ios';
  if (/SamsungBrowser/.test(u)) return 'samsung';
  if (/Android/.test(u)) return 'android';
  return 'pc';
}

function langkah(apa) {
  const N = apa === 'kamera' ? 'Kamera' : 'Lokasi';
  const L = {
    ios: [
      apa === 'lokasi' ? 'Buka Pengaturan HP → Privasi & Keamanan → Layanan Lokasi → nyalakan.' : null,
      apa === 'lokasi' ? 'Masih di Layanan Lokasi, gulir ke bawah → Situs Web Safari → pilih "Saat Menggunakan App".' : null,
      'Kembali ke Safari, ketuk tombol "aA" di kotak alamat → Pengaturan Situs Web.',
      N + ' → pilih "Izinkan".'],
    'ios-chrome': [
      'Buka Pengaturan HP → gulir ke bawah → Chrome.',
      N + ' → nyalakan' + (apa === 'lokasi' ? ' / pilih "Saat Menggunakan App"' : '') + '.',
      apa === 'lokasi' ? 'Pastikan juga Pengaturan → Privasi & Keamanan → Layanan Lokasi menyala.' : null],
    android: [
      apa === 'lokasi' ? 'Tarik layar dari atas, pastikan tombol Lokasi menyala.' : null,
      'Di Chrome, ketuk ikon kecil di kiri alamat web (gembok/pengaturan) → Izin.',
      N + ' → pilih "Izinkan".',
      'Kalau tidak ada: Pengaturan HP → Aplikasi → Chrome → Izin → ' + N + ' → Izinkan.'],
    samsung: [
      apa === 'lokasi' ? 'Tarik layar dari atas, pastikan tombol Lokasi menyala.' : null,
      'Buka Pengaturan HP → Aplikasi → Samsung Internet → Izin.',
      N + ' → pilih "Izinkan".'],
    pc: [
      'Klik ikon gembok di kiri alamat web.',
      N + ' → pilih "Izinkan".']
  };
  return (L[jenisHp()] || L.pc).filter(Boolean);
}

// Kotak panduan (dipasang di bawah pesan gagal). Tombol "Sudah, coba lagi" memuat ulang halaman supaya izin baru terbaca.
export function izinHtml(apa) {
  const t = apa === 'kamera' ? 'kamera' : 'lokasi';
  return '<div class="areabox out" style="display:block;margin-top:8px"><b style="display:flex;align-items:center;gap:6px">' + svg('warn', 16) +
    'Cara menyalakan izin ' + t + '</b><ol style="margin:6px 0 8px 18px;padding:0;font-size:14px;line-height:1.45">' +
    langkah(apa).map(s => '<li>' + esc(s) + '</li>').join('') + '</ol>' +
    '<div class="btnrow"><button class="btn primary flex1" data-act="izinulang">' + svg('refresh', 16) + 'Sudah, coba lagi</button></div>' +
    '<p class="cap" style="margin-top:6px">Masih gagal? Hubungi admin. Percobaan Anda sudah tercatat.</p></div>';
}
