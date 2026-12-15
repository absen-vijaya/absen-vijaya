// FITUR ABSEN · kotak "Absen belum berhasil" + bukti percobaan untuk staf (desain: desain/Mockup_BuktiMencoba*.png).
// Data dari coba_saya (percobaan absen masuk hari ini). Muncul hanya bila ada percobaan yang gagal.
import { call } from '../../js/inti.js';
import { esc, svg, A } from '../../js/ui.js';
import { X } from './keadaan.js';

export const C = { list: [], t: 0 };
const KATA = {
  sinyal: ['Sinyal internet putus waktu absen dikirim.', 'pindah ke tempat yang sinyalnya bagus, lalu tekan Absen Masuk lagi.'],
  server: ['Sistem sedang ramai.', 'tunggu sekitar 1 menit, lalu tekan Absen Masuk lagi.'],
  kamera: ['Kamera tidak bisa dibuka.', 'izinkan kamera untuk aplikasi ini, atau pakai kamera bawaan HP, lalu ambil foto lagi.'],
  wajah: ['Wajah di selfie belum terbaca jelas.', 'lepas masker, topi, atau helm, cari tempat yang terang, pasang wajah di dalam bingkai, lalu ambil foto lagi.'],
  siap: ['Pemeriksa wajah belum siap karena sinyal lemah.', 'tunggu sebentar di menu Absen sampai tulisan di kamera berubah, lalu ambil foto lagi. Lewat 15 detik, foto tetap diterima.'],
  nol: ['Wajah tidak terlihat oleh kamera.', 'hadapkan wajah lurus ke kamera, pegang HP setinggi wajah, jangan membelakangi lampu, bersihkan kaca kamera depan.'],
  gelap: ['Tempatnya terlalu gelap.', 'nyalakan lampu atau pindah ke dekat pintu/jendela, cahaya harus di depan wajah.'],
  tutup: ['Wajah tertutup (masker, helm, topi, atau tangan).', 'lepas penutup wajah dan jauhkan tangan dari wajah, lalu ambil foto lagi.'],
  posisi: ['Posisi wajah belum pas di bingkai.', 'atur jarak HP sampai dahi dan dagu masuk bingkai, wajah di tengah.'],
  lokasi: ['Lokasi HP belum terbaca.', 'nyalakan GPS dan izinkan lokasi, pindah ke tempat terbuka, lalu tekan Perbarui lokasi.']
};
const PENDEK = { sinyal: 'sinyal', server: 'sistem ramai', kamera: 'kamera', wajah: 'wajah', siap: 'pemeriksa belum siap', nol: 'wajah tak terlihat', gelap: 'terlalu gelap', tutup: 'wajah tertutup', posisi: 'posisi wajah', lokasi: 'lokasi', lain: 'gagal' };

// Ambil ulang daftar percobaan (hanya perlu saat belum masuk atau tercatat telat). Gagal = diam saja.
export async function muatCoba() {
  if (A.day.state !== 'belum' && !A.day.late) { C.list = []; return; }
  try { C.list = await call('coba_saya'); C.t = Date.now(); } catch (e) { /* kotak tidak tampil */ }
}

export function kotakCoba() {
  const gagal = C.list.filter(x => x.hasil !== 'berhasil'); if (!gagal.length) return '';
  const belum = A.day.state === 'belum', awal = gagal[0].jam;
  if (!belum && !(A.day.late && awal < String(A.day.masuk).slice(0, 5))) return '';
  const akhir = gagal[gagal.length - 1], [kal, cara] = KATA[akhir.jenis] || [akhir.sebab || 'Absen belum tersimpan.', 'coba lagi. Kalau terus gagal, hubungi admin.'];
  const lokOk = akhir.jenis === 'lokasi' && X.pos && Date.now() - X.pos.ts < 120000;   // GPS sudah terbaca lagi: jangan tampilkan keluhan lama
  const [k2, c2] = lokOk ? ['Lokasi sekarang sudah terbaca.', 'tekan Absen Masuk lagi.'] : [kal, cara];
  const daftar = C.list.map(x => esc(x.jam) + ' · ' + (x.hasil === 'berhasil' ? '<b>berhasil masuk</b>' : 'gagal (' + (PENDEK[x.jenis] || 'gagal') + ')')).join('<br>');
  return '<section class="card" style="border-left:4px solid var(--err)">' +
    (belum ? `<h3 style="margin:0 0 6px;color:var(--err)">Absen belum berhasil</h3><p style="margin:0 0 10px;font-size:15.5px">${esc(k2)}<br><b>${lokOk ? 'Langkah berikutnya' : 'Cara memperbaiki'}:</b> ${esc(c2)}</p>` : '') +
    `<div style="padding:10px 12px;border-radius:10px;background:rgba(16,185,129,.12);color:var(--ok)"><b>${svg('check', 16)} Percobaan absenmu sudah tercatat jam ${esc(awal)}</b>` +
    `<div style="font-size:14px;margin-top:3px">${belum ? 'Kalau nanti absenmu masuk lebih lambat, admin bisa melihat bahwa kamu sudah mencoba lebih awal.' : 'Admin bisa melihat bahwa kamu sudah mencoba lebih awal dan bisa memaafkan telatnya.'}</div></div>` +
    `<div class="dim" style="font-size:14px;margin-top:10px"><span class="eyebrow">Percobaan hari ini</span><br>${daftar}</div></section>`;
}
