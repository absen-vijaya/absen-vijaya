// FITUR ABSEN · keadaan bersama bagian-bagian menu Absen (lokasi, kamera, tombol) + lapor penolakan di HP.
import { call } from '../../js/inti.js';
import { lsGet, lsSet, toast } from '../../js/ui.js';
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
    const o = { a: String(a).replace(/\n/g, ' · '), hp: hpInfo(), aksi: aksi || X.selfieFor || 'masuk', w: t };
    call('lapor', { p_a: o.a, p_hp: o.hp, p_aksi: o.aksi }).catch(e => { if (e.kode === 'JARINGAN' || e.kode === 'SERVER') simpanAntre(o); });
  } catch (e) { /* abaikan */ }
}

// Antrean laporan saat tanpa sinyal: disimpan di HP ini (maks 20), dikirim otomatis begitu sinyal kembali. Tidak ada yang hilang diam-diam.
const antre = () => { try { return JSON.parse(lsGet('av_antre') || '[]'); } catch (e) { return []; } };
function simpanAntre(o) { const q = antre(); q.push(o); lsSet('av_antre', JSON.stringify(q.slice(-20))); }
let mengirim = false;
export async function kirimAntre() {
  const q = antre(); if (!q.length || mengirim || !navigator.onLine) return; mengirim = true; let n = 0;
  try {
    for (const o of q) {
      try { await call('lapor_tunda', { p_a: o.a, p_hp: o.hp, p_aksi: o.aksi, p_waktu: o.w }); n++; }
      catch (e) { if (e.kode === 'JARINGAN' || e.kode === 'SERVER') break; n++; }   // ditolak (mis. sesi habis) = dibuang, sisanya dicoba lagi nanti
    }
    lsSet('av_antre', q.length > n ? JSON.stringify(q.slice(n)) : null);
    if (n) toast('Catatan percobaan absen terkirim\n' + n + ' catatan yang tertunda karena tidak ada sinyal sudah sampai ke admin.');
  } finally { mengirim = false; }
}
addEventListener('online', () => setTimeout(kirimAntre, 2000));
setTimeout(kirimAntre, 3000);
