// FITUR ABSEN · kamera selfie + cek wajah di HP (MediaPipe). Disalin dari JS_Absen lama, cek masker diperketat (v1.1):
// tempat gelap ditolak lebih tegas, area mulut dibandingkan dengan pipi (masker hitam di tempat gelap), wajah harus "ok" beberapa kali berturut-turut.
// Wajah TIDAK dicocokkan dengan siapa pun. Pemeriksa gagal dimuat = absen tetap jalan, foto ditandai untuk admin.
import { $, toast, A } from '../../js/ui.js';
import { X, IOS, lapor } from './keadaan.js';
import { izinGate } from './lokasi.js';

// Batas cek wajah di satu tempat supaya mudah disetel setelah diuji dengan foto asli
const BATAS = { gelapPipi: 55, kulitMin: .25, mulutMin: .22, mulutBanding: .5, mulutTerang: .6, dahiMin: .22, okBeruntun: 3 };
export const CAM = { host: null, video: null, stream: null };
const FACE = { lm: null, load: null, run: false, t: 0, st: '', gagal: false, cv: null, okRun: 0, hand: null, handLoad: null, handGagal: false };
const MPSRC = ['https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14', 'https://unpkg.com/@mediapipe/tasks-vision@0.10.14', 'https://fastly.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'];
const MPMODEL = ['https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task', 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task'];
export const FTIP = { utuh: 'Wajah harus terlihat utuh di dalam kotak foto, dari dahi sampai dagu. Jauhkan HP sedikit atau turunkan kamera, lalu coba lagi.', tangan: 'Ada tangan di depan wajah. Turunkan tangan sampai wajah terlihat jelas, lalu coba lagi.', nol: 'Kamera belum menemukan wajah. Hadapkan wajah lurus ke kamera, jangan tertutup tangan atau rambut.', jauh: 'Wajah terlalu kecil di layar. Dekatkan HP sampai wajah memenuhi bingkai kepala.', tengah: 'Wajah keluar dari bingkai. Geser HP sampai wajah pas di tengah bingkai kepala.', masker: 'Mulut atau hidung tertutup. Lepas masker atau penutup wajah, dan jauhkan tangan dari wajah, lalu coba lagi.', helm: 'Dahi tertutup. Lepas helm, topi, atau kupluk. Kalau berponi, sibakkan sedikit sampai dahi terlihat.', gelap: 'Cahaya kurang atau wajah membelakangi lampu. Pindah ke tempat lebih terang dan hadapkan wajah ke arah cahaya.', tahan: 'Tahan posisi sebentar sampai garis bingkai hijau, lalu tekan Ambil Foto lagi.' };
export const FMSG = { utuh: 'Wajah belum utuh, mundurkan HP sampai dagu terlihat', tangan: 'Tangan menutupi wajah', nol: 'Wajah belum terlihat', jauh: 'Dekatkan wajah ke kamera', tengah: 'Pasang wajah di tengah bingkai', masker: 'Mulut tertutup, lepas masker atau tangan', helm: 'Lepas helm atau topi dulu', gelap: 'Cari tempat lebih terang', tahan: 'Tahan posisi sebentar', ok: 'Wajah terlihat, silakan foto' };
export const faceSt = () => FACE.st;
export const faceGagal = () => FACE.gagal;

export function camHost() {
  if (!CAM.host) {
    CAM.host = document.createElement('div'); CAM.host.className = 'camhost';
    CAM.video = document.createElement('video'); CAM.video.setAttribute('playsinline', ''); CAM.video.setAttribute('autoplay', ''); CAM.video.muted = true;
    CAM.host.appendChild(CAM.video);
  }
  return CAM.host;
}
export async function startCam() {
  if (X.cam.st !== 'idle') return;
  X.cam = { st: 'wait', msg: '' };
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('tidak ada');
    await izinGate();
    // coba 3x: kamera kadang masih dipegang aplikasi lain. Percobaan berikutnya lebih sederhana.
    let s = null, ce = null; const opsi = [{ facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } }, { facingMode: 'user' }, true];
    for (let i = 0; i < 3 && !s; i++) {
      try { s = await navigator.mediaDevices.getUserMedia({ video: opsi[i], audio: false }); }
      catch (x) { ce = x; if (x?.name === 'NotAllowedError') break; await new Promise(r => setTimeout(r, 800)); }
    }
    if (!s) throw ce || new Error('gagal');
    camHost(); CAM.stream = s; CAM.video.srcObject = s;
    try { await CAM.video.play(); } catch (e) { /* diputar saat tampil */ }
    X.cam = { st: 'live', msg: '' }; faceStart();
  } catch (e) {
    const nm = e?.name || String(e?.message || e);
    if (IOS) X.cam = { st: 'file', msg: 'Tekan Ambil Foto untuk membuka kamera HP. Foto diperiksa otomatis setelah diambil.' };
    else {
      X.cam = nm === 'NotAllowedError'
        ? { st: 'file', msg: 'Izin kamera ditolak. Izinkan kamera untuk aplikasi ini di pengaturan browser, atau tekan Ambil Foto untuk memakai kamera HP.' }
        : { st: 'file', ulang: true, msg: 'Kamera tidak bisa dibuka (mungkin sedang dipakai aplikasi lain). Tutup aplikasi kamera/WA/video call, lalu tekan Buka Kamera Lagi.' };
      lapor('Kamera langsung gagal: ' + nm + (e?.message ? ' (' + String(e.message).slice(0, 80) + ')' : ''));
    }
  }
  if (A.page === 'absen') X.gambar();
}
export function stopCam() {
  faceStop();
  if (CAM.stream) { try { CAM.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* abaikan */ } CAM.stream = null; }
  if (CAM.video) CAM.video.srcObject = null;
  if (X.cam.st === 'live' || X.cam.st === 'wait') X.cam = { st: 'idle', msg: '' };
}
// Foto hitam (kamera belum benar-benar menyala): rata-rata terang gambar kecil hampir nol.
function hitam(src) {
  try { const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, 24, 24);
    const d = g.getImageData(0, 0, 24, 24).data; let t = 0; for (let i = 0; i < d.length; i += 4) t += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; return t / (d.length / 4) < 12; }
  catch (e) { return false; }
}
function tolakHitam() { toast('Foto masih hitam\nKamera belum menyala sempurna. Tunggu 2 detik sampai wajah terlihat di layar, lalu tekan Ambil Foto lagi.', 'err'); lapor('Foto hitam ditolak (kamera belum menyala)'); }
function toJpeg(src, w, h) {
  const k = Math.min(1, 640 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  let q = 0.72, u = c.toDataURL('image/jpeg', q);
  while (u.length > 900000 && q > 0.35) { q -= 0.12; u = c.toDataURL('image/jpeg', q); }
  return u;
}
// Gambar kecil (±200px) untuk Cek Foto, dibuat di HP. Gagal / lebih dari 3 detik = '' (server pakai foto asli).
export function fotoKecil(u) {
  return new Promise(ok => {
    const im = new Image(), t = setTimeout(() => ok(''), 3000);
    im.onload = () => { try { const k = Math.min(1, 200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); clearTimeout(t); ok(c.toDataURL('image/jpeg', 0.7).split(',')[1] || ''); } catch (e) { clearTimeout(t); ok(''); } };
    im.onerror = () => { clearTimeout(t); ok(''); }; im.src = u;
  });
}
function fotoSiap(u) {
  X.photoK = ''; fotoKecil(u).then(k => { if (X.photo === u) X.photoK = k; });
  X.photo = u; X.photoWarn = ''; stopCam(); X.gambar();
  const f = $('.shotflash'); if (f) { f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
}
const tolakWajah = (st, asal) => { toast((FMSG[st] || FMSG.nol) + '\n' + (FTIP[st] || FTIP.nol), 'err'); lapor('Cek wajah' + asal + ': ' + (FMSG[st] || FMSG.nol)); };
export function ambilFoto() {
  if (!(X.cam.st === 'live' && CAM.video?.videoWidth)) { faceLoad(); $('#selfieFile').click(); return; }   // kamera langsung tidak bisa: kamera bawaan HP
  if (hitam(CAM.video)) return tolakHitam();
  if (!FACE.lm && FACE.gagal) { X.wajah = 'tanpa'; fotoSiap(toJpeg(CAM.video, CAM.video.videoWidth, CAM.video.videoHeight)); return; }   // semua server gagal: tetap boleh, ditandai
  if (!FACE.lm || (FACE.handLoad && !FACE.hand && !FACE.handGagal)) { toast('Pemeriksa wajah sedang disiapkan\nTunggu beberapa detik, lalu tekan Ambil Foto lagi.', 'info'); lapor('Pemeriksa wajah belum siap (kamera langsung)'); return; }
  let st = ''; try { st = faceCek(CAM.video, CAM.video.videoWidth, CAM.video.videoHeight); } catch (e) { /* dianggap belum terlihat */ }
  if (st === 'ok' && FACE.okRun < BATAS.okBeruntun) st = 'tahan';   // beberapa pemeriksaan berturut-turut harus lolos
  faceTampil(st);
  if (st !== 'ok') return tolakWajah(st, '');
  X.wajah = 'ok'; fotoSiap(toJpeg(CAM.video, CAM.video.videoWidth, CAM.video.videoHeight));
}
// Kamera bawaan HP: foto lama / dari galeri ditolak, wajah tetap dicek.
export function pasangFile() {
  $('#selfieFile').onchange = function () {
    const f = this.files?.[0]; this.value = ''; if (!f) return;
    if (Date.now() - (f.lastModified || 0) > 120000) { toast('Foto ditolak\nFoto harus diambil langsung dari kamera saat itu juga, bukan foto lama. Tekan Ambil Foto lagi.', 'err'); lapor('Foto kamera bawaan ditolak: dianggap foto lama (selisih ' + Math.round((Date.now() - (f.lastModified || 0)) / 1000) + ' dtk)'); return; }
    const url = URL.createObjectURL(f), im = new Image();
    if (!FACE.lm && !FACE.gagal) toast('Memeriksa foto…\nTunggu sebentar.', 'info');
    im.onload = () => faceLoad().then(() => Promise.race([FACE.handLoad, new Promise(r => setTimeout(r, 20000))])).then(() => {
      try {
        if (!(im.naturalWidth >= 100 && im.naturalHeight >= 100)) throw new Error('ukuran foto ' + im.naturalWidth + 'x' + im.naturalHeight);
        const k = Math.min(1, 640 / Math.max(im.naturalWidth, im.naturalHeight)), cv = document.createElement('canvas');
        cv.width = Math.max(1, Math.round(im.naturalWidth * k)); cv.height = Math.max(1, Math.round(im.naturalHeight * k)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        let st = 'ok', pgl = false;
        if (FACE.lm) { try { st = faceCek(cv, cv.width, cv.height, true); } catch (x) { pgl = true; st = 'ok'; lapor('Pemeriksa wajah error (foto diterima, ditandai): ' + (x?.message || x)); } }
        if (!FACE.lm && !FACE.gagal) st = 'siap';
        if (st === 'siap') { toast('Pemeriksa wajah sedang disiapkan\nTunggu beberapa detik, lalu tekan Ambil Foto lagi.', 'info'); lapor('Pemeriksa wajah belum siap (kamera bawaan)'); }
        else if (st !== 'ok') tolakWajah(st, ' (kamera bawaan)');
        else { X.wajah = FACE.lm && !pgl ? 'ok' : 'tanpa'; fotoSiap(toJpeg(cv, cv.width, cv.height)); }
      } catch (e) { toast('Foto tidak terbaca\nAmbil foto lagi.', 'err'); lapor('Foto tidak terbaca: ' + (e?.message || e)); }
      URL.revokeObjectURL(url);
    });
    im.onerror = () => { URL.revokeObjectURL(url); toast('Foto tidak terbaca\nAmbil foto lagi.', 'err'); lapor('Foto kamera bawaan tidak bisa dibuka (' + (f.type || '?') + ')'); };
    im.src = url;
  };
}

/* ---------- pemeriksa wajah: dicoba dari beberapa server bergantian ---------- */
export function faceLoad() {
  if (FACE.load) return FACE.load;
  const batas = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('lama')), ms))]);
  FACE.load = (async () => {
    for (const src of MPSRC) {
      try {
        const V = await batas(import(src + '/vision_bundle.mjs'), 15000), fs = await batas(V.FilesetResolver.forVisionTasks(src + '/wasm'), 15000);
        for (const m of MPMODEL) {
          const o = d => ({ baseOptions: { modelAssetPath: m, delegate: d }, runningMode: 'IMAGE', numFaces: 1 });
          try { FACE.lm = await batas(V.FaceLandmarker.createFromOptions(fs, o('GPU')), 20000); }
          catch (e) { try { FACE.lm = await batas(V.FaceLandmarker.createFromOptions(fs, o('CPU')), 20000); } catch (e2) { /* model berikutnya */ } }
          if (FACE.lm) {
            FACE.handLoad = (async () => {   // pendeteksi tangan: menolak wajah yang ditutup tangan
              const hm = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
              const ho = d => ({ baseOptions: { modelAssetPath: hm, delegate: d }, runningMode: 'IMAGE', numHands: 2 });
              try { FACE.hand = await batas(V.HandLandmarker.createFromOptions(fs, ho('GPU')), 20000); }
              catch (e) { try { FACE.hand = await batas(V.HandLandmarker.createFromOptions(fs, ho('CPU')), 20000); } catch (e2) { /* tanpa cek tangan */ } }
              if (!FACE.hand) FACE.handGagal = true;
            })();
            return;
          }
        }
      } catch (e) { /* server berikutnya */ }
    }
    FACE.gagal = true;
  })();
  return FACE.load;
}
/* Hasil: ok / nol / jauh / tengah / tangan / masker / helm / gelap. Masker & helm dibaca dari warna kulit di sekitar mulut dan dahi. */
export function faceCek(src, w, h, bebas, ringan) {
  const r = FACE.lm.detect(src), L = r?.faceLandmarks?.[0];
  if (!L) return 'nol';
  let x0 = 1, x1 = 0, y0 = 1, y1 = 0; L.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
  if (FACE.hand && !ringan) {
    try { const hh = FACE.hand.detect(src), ty = y0 + (y1 - y0) * .3; if ((hh?.landmarks || []).some(t => t.filter(p => p.x > x0 && p.x < x1 && p.y > ty && p.y < y1).length >= 3)) return 'tangan'; } catch (e) { /* abaikan */ }
  }
  if (!bebas) {   // wajah (dahi sampai dagu) harus utuh di bagian video yang TERLIHAT di kotak foto (video dipotong mengikuti kotak)
    const fb = document.querySelector('#selfie .finder'), vw = w / h, bw = fb && fb.clientHeight ? fb.clientWidth / fb.clientHeight : vw;
    const px = vw > bw ? (1 - bw / vw) / 2 : 0, py = vw < bw ? (1 - vw / bw) / 2 : 0, m = .02;
    if (y0 < py + m || y1 > 1 - py - m || x0 < px + m || x1 > 1 - px - m) return 'utuh';
  }
  if (!bebas) { if (x1 - x0 < .28) return 'jauh'; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; if (cx < .3 || cx > .7 || cy < .25 || cy > .75) return 'tengah'; }
  const c = FACE.cv || (FACE.cv = document.createElement('canvas')); c.width = 160; c.height = Math.max(1, Math.round(160 * h / w));
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
  const kulit = ids => { let n = 0, k = 0, y = 0, rr = 0; ids.forEach(i => { const p = L[i]; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) {
    const px = Math.round(p.x * W) + b, py = Math.round(p.y * H) + a; if (px < 0 || py < 0 || px >= W || py >= H) continue;
    const o = (py * W + px) * 4, R = d[o], G = d[o + 1], B = d[o + 2], Y = .299 * R + .587 * G + .114 * B, Cb = 128 - .1687 * R - .3313 * G + .5 * B, Cr = 128 + .5 * R - .4187 * G - .0813 * B;
    n++; y += Y; rr += Cr; if (Y > 30 && Cb >= 70 && Cb <= 135 && Cr >= 128 && Cr <= 185 && Cr - Cb >= 6) k++; } }); return { s: n ? k / n : 0, y: n ? y / n : 0, r: n ? rr / n : 0 }; };
  const pipi = kulit([50, 280, 118, 347]), mulut = kulit([0, 17, 61, 291, 37, 267, 84, 314]), dahi = kulit([9, 107, 336, 108, 337]);
  if (pipi.y < BATAS.gelapPipi || (pipi.s < BATAS.kulitMin && mulut.s < BATAS.kulitMin && dahi.s < BATAS.kulitMin)) return 'gelap';
  // Masker: mulut bukan warna kulit, ATAU jauh lebih "tidak berkulit" dari pipi, ATAU jauh lebih gelap dari pipi (masker hitam).
  if (mulut.s < BATAS.mulutMin || (pipi.s >= .4 && mulut.s < pipi.s * BATAS.mulutBanding) || mulut.y < pipi.y * BATAS.mulutTerang) return 'masker';
  if (dahi.s < BATAS.dahiMin) return 'helm';
  return 'ok';
}
export function faceTampil(st) {
  FACE.st = st; const f = $('#selfie .finder'); if (!f || f.classList.contains('shot')) return;
  f.classList.toggle('fok', st === 'ok'); f.classList.toggle('fbad', !!st && st !== 'ok');
  const t = $('#selfie .ftag'); if (t) t.textContent = st ? FMSG[st] : (FACE.gagal ? 'Pasang wajah di dalam bingkai' : 'Menyiapkan pemeriksa wajah…');
}
function faceTick() {
  if (!FACE.run) return; requestAnimationFrame(faceTick);
  const n = performance.now(); if (n - FACE.t < 450 || !FACE.lm || !CAM.video?.videoWidth) return; FACE.t = n;
  let st = ''; try { st = faceCek(CAM.video, CAM.video.videoWidth, CAM.video.videoHeight, false, true); } catch (e) { /* abaikan */ }
  FACE.okRun = st === 'ok' ? FACE.okRun + 1 : 0;
  if (st !== FACE.st) faceTampil(st);
}
function faceStart() { if (FACE.run) return; FACE.run = true; FACE.st = ''; FACE.okRun = 0; faceLoad().then(() => { if (!FACE.lm) faceTampil(''); }); requestAnimationFrame(faceTick); }
function faceStop() { FACE.run = false; FACE.st = ''; FACE.okRun = 0; }
