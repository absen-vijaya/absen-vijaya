// FITUR ABSEN · lokasi GPS (beberapa pembacaan digabung) + peta toko (Leaflet + OpenStreetMap). Disalin dari JS_Absen lama.
import { $, A, svg, esc, dlg, lsGet, lsSet } from '../../js/ui.js';
import { X, lapor } from './keadaan.js';

export const hav = (a, b, c, d) => { const R = 6371000, r = Math.PI / 180, x = (c - a) * r, y = (d - b) * r, q = Math.sin(x / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin(y / 2) ** 2; return R * 2 * Math.atan2(Math.sqrt(q), Math.sqrt(1 - q)); };
const tolGps = acc => Math.min(Math.max((+acc || 0) - 20, 0), 50);
export function locInfo() {
  if (!X.pos || !A.toko.length) return null;
  let best = null;
  A.toko.forEach(s => { const d = hav(X.pos.lat, X.pos.lng, s.lat, s.lng); if (!best || d < best.dist) best = { st: s, dist: d }; });
  best.tol = tolGps(X.pos.acc); best.inside = best.dist <= best.st.r + best.tol; return best;
}
function gpsPesan(e) {
  if (e && e.code === 1) return 'Izin lokasi ditolak. Izinkan lokasi untuk halaman ini di pengaturan browser atau HP, lalu tekan Coba lagi.';
  if (e && e.code === 2) return 'Lokasi tidak ditemukan. Nyalakan GPS dan pilih mode lokasi akurasi tinggi, lalu coba lagi.';
  return 'Sinyal GPS lemah. Pindah ke dekat jendela atau tempat terbuka, matikan mode hemat baterai, lalu coba lagi.';
}
// Penjelasan singkat SEBELUM kotak izin bawaan HP muncul. Tampil sekali per HP.
let izinP = null;
export function izinGate() {
  if (izinP) return izinP;
  izinP = new Promise(async res => {
    if (lsGet('absenIzin') === '1') return res();
    await new Promise(r => { const iv = setInterval(() => { if ($('#dlgwrap')?.hidden !== false) { clearInterval(iv); r(); } }, 200); });   // tunggu sapaan selamat datang selesai
    dlg({ kind: 'ask', title: 'Sebentar lagi muncul kotak izin', text: 'Aplikasi memakai kamera untuk foto selfie dan lokasi untuk memeriksa bahwa Anda ada di toko. Setelah ini HP menampilkan kotak izin. Pilih Izinkan. Suara tidak direkam.',
      btns: [{ t: 'Mengerti, lanjut', primary: true, fn: () => lsSet('absenIzin', '1') }] });
    $('#dlgwrap').onclick = null;
    const iv = setInterval(() => { const w = $('#dlgwrap'); if (!w || w.hidden) { clearInterval(iv); res(); } }, 250);
  });
  return izinP;
}
export const getPos = onProg => izinGate().then(() => getPosRaw(onProg));
// Hasil akhir: rata-rata berbobot dari pembacaan yang sejalan; akurasi yang dilaporkan tetap akurasi terbaik (jujur).
const GPSB = { baik: 25, cukup: 100, tunggu: 12000, maks: 30000, stabil: 6000 };
function gabung(list, best) {
  let sw = 0, sl = 0, sg = 0, n = 0;
  list.forEach(c => { if (c.acc > best.acc * 2.5 || hav(best.lat, best.lng, c.lat, c.lng) > Math.max(best.acc * 2, 30)) return; const w = 1 / Math.max(c.acc, 3) ** 2; sw += w; sl += w * c.lat; sg += w * c.lng; n++; });
  return n < 2 || !sw ? best : { lat: sl / sw, lng: sg / sw, acc: best.acc, ts: Date.now(), n };
}
function getPosRaw(onProg) {
  return new Promise((res, rej) => {
    if (!navigator.geolocation) return rej({ kode: 'GPS', pesan: 'Browser ini tidak mendukung lokasi. Coba buka lewat Chrome atau Safari.' });
    let best = null, lastErr = null, done = false, wid = null; const list = [], t0 = Date.now(); let tBaik = t0, t1, t2;
    const stop = () => { done = true; try { if (wid != null) navigator.geolocation.clearWatch(wid); } catch (x) { /* abaikan */ } clearTimeout(t1); clearTimeout(t2); };
    const fin = () => { if (done) return; stop(); if (!best) return rej({ kode: 'GPS', pesan: gpsPesan(lastErr), izin: lastErr?.code === 1 });
      let sb = 0; list.forEach(c => { sb = Math.max(sb, hav(list[0].lat, list[0].lng, c.lat, c.lng)); });   // sebaran titik mentah (bahan cek fake GPS)
      res({ ...gabung(list, best), ns: list.length, sebar: Math.round(sb * 100) / 100 }); };
    wid = navigator.geolocation.watchPosition(p => {
      if (done) return;
      const c = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now() };
      list.push(c); if (list.length > 30) list.shift();
      if (!best || c.acc <= best.acc) { if (!best || c.acc < best.acc) tBaik = Date.now(); best = c; }
      try { onProg?.(best); } catch (x) { /* abaikan */ }
      if (best.acc <= GPSB.baik || (list.length >= 4 && best.acc <= 60 && Date.now() - tBaik >= GPSB.stabil)) fin();
    }, e => { lastErr = e; if (e && e.code === 1 && !done) { stop(); rej({ kode: 'GPS', pesan: gpsPesan(e), izin: true }); } }, { enableHighAccuracy: true, timeout: GPSB.maks, maximumAge: 0 });
    t1 = setTimeout(() => { if (best && best.acc <= GPSB.cukup) fin(); }, GPSB.tunggu);
    t2 = setTimeout(fin, GPSB.maks);
  });
}
let gpsT = 0;
export function gpsProg(b) {
  if (!X.busy && X.gps.st !== 'wait') return;
  const t = Date.now(); if (t - gpsT < 900) return; gpsT = t;
  X.gps.prog = Math.round(b.acc);
  if (X.busy) X.busyMsg = 'Mencari sinyal GPS (±' + X.gps.prog + ' m)…' + (X.gps.prog > 60 ? ' Dekati jendela atau tempat terbuka.' : '');
  X.gambar();
}
export async function refreshPos() {
  X.gps = { st: 'wait', msg: '' }; X.gambar();
  try { X.pos = await getPos(gpsProg); X.gps = { st: 'ok', msg: '' }; } catch (e) { X.gps = { st: 'err', msg: e.pesan, izin: !!e.izin }; lapor('GPS: ' + e.pesan); }
  X.gambar();
}

/* ---------- peta (Leaflet + peta jalan OpenStreetMap, dengan tampilan cadangan) ---------- */
const PIN = '<svg class="pin" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 1C8.7 1 2 7.6 2 15.8 2 27 17 43 17 43s15-16 15-27.2C32 7.6 25.3 1 17 1z" fill="#0f766e" stroke="#0a4f4a" stroke-width="1.5"/><circle cx="17" cy="16" r="6" fill="#fff"/></svg>';
const MAP = { host: null, map: null, layers: null, ok: 0, err: 0, L: null };
let leafletP = null;
function muatLeaflet() {   // dimuat hanya saat menu Absen dibuka (sama dengan versi lama: unpkg + kunci keaslian/SRI)
  return leafletP ||= new Promise((ok, no) => {
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    c.integrity = 'sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='; c.crossOrigin = ''; document.head.append(c);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; s.crossOrigin = ''; s.onload = () => ok(window.L); s.onerror = () => { leafletP = null; no(); };
    document.head.append(s);
  });
}
const gagalPeta = '<div class="mapfail">' + svg('warn', 18) + '<span>Peta tidak bisa dimuat di perangkat ini. Absen tetap bisa dilakukan. Lihat toko terdekat dan jaraknya di bawah.</span></div>';
export function mountMap() {
  const slot = $('#mapslot'); if (!slot) return;
  if (!MAP.L) { muatLeaflet().then(L => { MAP.L = L; mountMap(); }, () => { const s = $('#mapslot'); if (s) s.innerHTML = gagalPeta; }); return; }
  const L = MAP.L;
  if (!MAP.host) { MAP.host = document.createElement('div'); MAP.host.className = 'lmap'; }
  slot.appendChild(MAP.host);
  try {
    if (!MAP.map) {
      MAP.map = L.map(MAP.host, { zoomControl: true, attributionControl: true, tap: false }).setView([-6.2088, 106.8456], 16);
      MAP.map.attributionControl.setPrefix(false);
      const tl = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap', referrerPolicy: 'strict-origin-when-cross-origin' }).addTo(MAP.map);
      tl.on('tileload', () => { MAP.ok++; MAP.host.removeAttribute('data-tiles'); });
      tl.on('tileerror', () => { MAP.err++; if (MAP.err >= 4 && !MAP.ok) MAP.host.setAttribute('data-tiles', 'gagal'); });
      MAP.layers = L.layerGroup().addTo(MAP.map);
    }
    setTimeout(() => { if (!MAP.map) return; MAP.map.invalidateSize(); drawMap(); }, 0);
  } catch (e) { slot.innerHTML = gagalPeta; }
}
function drawMap() {
  const L = MAP.L; if (!MAP.map || !MAP.layers) return;
  MAP.layers.clearLayers(); const pts = [];
  A.toko.forEach(s => {
    L.circle([s.lat, s.lng], { radius: s.r, color: '#0f766e', weight: 2, dashArray: '6 5', fillColor: '#0f766e', fillOpacity: .12 }).addTo(MAP.layers);
    L.marker([s.lat, s.lng], { icon: L.divIcon({ className: '', html: PIN, iconSize: [34, 44], iconAnchor: [17, 43] }), keyboard: false })
      .bindTooltip(esc(s.n), { permanent: true, direction: 'bottom', className: 'tokolbl', offset: [0, 4] }).addTo(MAP.layers);
    pts.push([s.lat, s.lng]);
  });
  if (X.pos) {
    L.circle([X.pos.lat, X.pos.lng], { radius: Math.max(X.pos.acc, 5), color: '#4285f4', weight: 1, fillColor: '#4285f4', fillOpacity: .15 }).addTo(MAP.layers);
    L.marker([X.pos.lat, X.pos.lng], { icon: L.divIcon({ className: '', html: '<div class="mepos"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), keyboard: false, zIndexOffset: 500 }).addTo(MAP.layers);
    const li = locInfo(), b = [[X.pos.lat, X.pos.lng]]; if (li) b.push([li.st.lat, li.st.lng]);
    MAP.map.fitBounds(L.latLngBounds(b).pad(0.6), { maxZoom: 18, animate: false });
  } else if (pts.length) MAP.map.fitBounds(L.latLngBounds(pts).pad(0.4), { maxZoom: 17, animate: false });
}
export function lepasPeta() { if (MAP.host?.parentNode) MAP.host.parentNode.removeChild(MAP.host); }
