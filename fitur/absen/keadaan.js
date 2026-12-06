// FITUR ABSEN · keadaan bersama bagian-bagian menu Absen (lokasi, kamera, tombol) + lapor penolakan di HP.
import { call } from '../../js/inti.js';
export const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const X = { pos: null, gps: { st: 'idle', msg: '' }, photo: null, photoK: '', photoWarn: '', selfieFor: null, busy: null, busyMsg: '', req: null,
  over: false, cam: { st: 'idle', msg: '' }, wajah: '', gambar: () => {} };   // gambar = gambar ulang halaman Absen

// Lapor penolakan di HP (alasan + jenis HP/browser) = bukti staf sudah mencoba absen. Alasan sama paling sering 1x/menit.
const LAPOR = {};
function hpInfo() {
  const u = navigator.userAgent;
  return (IOS ? 'iPhone' : /Android/.test(u) ? 'Android' : 'Lain') + ' · ' + (/SamsungBrowser/.test(u) ? 'Samsung' : /EdgA|EdgiOS/.test(u) ? 'Edge' : /OPR/.test(u) ? 'Opera' : /FxiOS|Firefox/.test(u) ? 'Firefox' : /CriOS|Chrome/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Lain') + ' · kamera ' + (X.cam.st || '-');
}
export function lapor(a, aksi) {
  try {
    const k = String(a).split('\n')[0], t = Date.now(); if (LAPOR[k] && t - LAPOR[k] < 60000) return; LAPOR[k] = t;
    call('lapor', { p_a: String(a).replace(/\n/g, ' · '), p_hp: hpInfo(), p_aksi: aksi || X.selfieFor || 'masuk' }).catch(() => {});
  } catch (e) { /* abaikan */ }
}
