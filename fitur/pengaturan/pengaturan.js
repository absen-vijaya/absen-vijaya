// FITUR PENGATURAN (admin) · disalin dari JS_Pengaturan aplikasi lama. Server: pengaturan_muat, pengaturan_simpan (10_pengaturan.sql).
// Toko + peta + cari lokasi di sini; kelola staf di staf.js; Telegram/Sheet/arsip di jadwal.js.
import { S, call } from '../../js/inti.js';
import { CONFIG } from '../../js/config.js';
import { $, esc, svg, I, toast, dlg, sibuk, bayangan } from '../../js/ui.js';
import { staffKartu, klikStaf } from './staf.js';
import { jadwalKartu, klikJadwal } from './jadwal.js';

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'], PUSAT = [-6.2088, 106.8456];
const PIN = '<svg class="pin" viewBox="0 0 34 44" aria-hidden="true"><path d="M17 1C8.7 1 2 7.6 2 15.8 2 27 17 43 17 43s15-16 15-27.2C32 7.6 25.3 1 17 1z" fill="#0f766e" stroke="#0a4f4a" stroke-width="1.5"/><circle cx="17" cy="16" r="6" fill="#fff"/></svg>';
export const P = { d: null };                 // data halaman (dipakai staf.js & jadwal.js)
let EL = null, tQ = 0, Q = { i: null, t: '', res: null, busy: false, err: '' }, STM = {}, Lp = null;
const lat5 = v => v == null ? '-' : Number(v).toFixed(5), pad = n => (n < 10 ? '0' : '') + n;

export function buka(el, alat) {
  EL = el; P.alat = alat;
  if (!el._ps) { el._ps = 1; el.addEventListener('click', klik); el.addEventListener('input', ketik); el.addEventListener('change', ubah);
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset?.q != null) { e.preventDefault(); cari(+e.target.dataset.q); } }); }
  muat();
}
export function tutup() { hapusPeta(); }
export async function perbarui(paksa) {
  if (P.d?.dirty && !paksa) return new Promise((ok, no) => dlg({ kind: 'ask', title: 'Ada perubahan yang belum disimpan', text: 'Jika halaman diperbarui, perubahan yang belum disimpan akan hilang.',
    btns: [{ t: 'Batal', fn: () => no({ pesan: 'Perubahan belum disimpan.' }) }, { t: 'Tetap perbarui', primary: true, fn: () => perbarui(true).then(ok, no) }] }));
  const lama = P.d; P.d = null;
  if (!(await muat())) { P.d = lama; if (lama) gambar(); throw {}; }
}

async function muat() {
  if (P.d?.dirty) { gambar(); return true; }
  if (!P.d) { P.d = contoh(); gambar(true); bayangan(EL); P.d = null; }
  try { await ambil(); gambar(); return true; }
  catch (e) { if (!P.d) EL.innerHTML = `<div class="empty">${esc(e.pesan || 'Pengaturan belum bisa dimuat.')}<br><button class="btn sm" data-psretry="1" style="margin-top:10px">Coba lagi</button></div>`; return false; }
}
export async function ambil() {
  const d = await call('pengaturan_muat'), lama = P.d;
  P.d = { ...d, toko: d.toko.map(t => ({ ...t, set: isFinite(t.lat) && isFinite(t.lng) && !(t.lat === 0 && t.lng === 0) })), dirty: false, showAll: lama?.showAll || false };
}
export function gambarUlang() { const y = scrollY; gambar(); scrollTo(0, y); }

// data contoh untuk bayangan loading (bentuk sama dengan isi asli)
function contoh() {
  return { set: { jamMasuk: '08:00', tol: 0, buka: 60, batas: 60, mode: 'tandai', auto: '20:30', laporan: '08:10', liburBesok: '20:00', chatId: '', sheetId: '', hari: [1, 1, 1, 1, 1, 1, 1] },
    toko: [{ n: 'VIJAYA TOKO', lat: -6.3, lng: 106.7, r: 20, on: true, set: true }], staff: ['Admin', 'Staf Satu', 'Staf Dua'].map((n, i) => ({ u: 'staf' + i, n, peran: i ? 'staff' : 'admin', aktif: true })),
    arsip: [], isi: { mb: 0, persen: 0 }, jadwal: '', tgSiap: true, contoh: true };
}

function qres(i) { return `<div id="qr${i}">${qisi(i)}</div>`; }
function qisi(i) {
  if (Q.i !== i) return '';
  if (Q.busy) return '<div class="qres"><p class="none"><span class="spin" style="width:13px;height:13px;border-width:2px"></span> Mencari lokasi…</p></div>';
  if (Q.err) return `<div class="qres"><p class="none">${esc(Q.err)}</p></div>`;
  if (!Q.res) return '';
  if (!Q.res.length) return '<div class="qres"><p class="none">Lokasi tidak ditemukan. Coba nama jalan atau kota lain, atau tempel koordinat (contoh: -6.20880, 106.84560).</p></div>';
  return '<div class="qres">' + Q.res.map((p, k) => `<button type="button" data-qpick="${i}:${k}">${svg('pin', 18)}<span>${esc(p.n)}</span></button>`).join('') + '</div>';
}
function tokoKartu(s, i) {
  return `<div class="store${s.on ? '' : ' off'}" data-store="${i}"><div class="row"><div class="nm">${svg('store', 18)}<input data-sn="${i}" value="${esc(s.n)}" maxlength="60" aria-label="Nama toko"></div><button class="sw" role="switch" aria-checked="${s.on}" aria-label="Toko aktif" data-son="${i}"></button></div>` +
    `<div class="fld"><label for="q${i}">Cari lokasi toko</label><div class="lsearch"><input id="q${i}" data-q="${i}" type="text" autocomplete="off" placeholder="Nama jalan, tempat, atau kota" value="${esc(Q.i === i ? Q.t : '')}"><button class="btn sm primary" data-qgo="${i}" aria-label="Cari lokasi"${Q.busy && Q.i === i ? ' disabled' : ''}>${svg('target', 16)}Cari</button></div></div>` +
    qres(i) + `<div class="smap2" id="smap${i}"></div><p class="mapcap">Ketuk peta atau seret pin untuk menggeser titik. Titik berlaku setelah Simpan Perubahan.</p>` +
    `<div class="mono dim" style="font-size:14px" id="sc${i}">${s.set ? 'Titik sekarang: ' + lat5(s.lat) + ', ' + lat5(s.lng) : 'Titik belum ditentukan. Cari lokasi atau ketuk peta.'}</div>` +
    `<div class="slider"><div class="top"><span>Radius absen</span><b id="sr${i}">${Math.round(s.r)} m</b></div><input type="range" min="10" max="200" step="5" value="${Math.round(s.r)}" data-sr="${i}" aria-label="Radius toko"><div class="row dim" style="font-size:13px"><span>10 m</span><span>Disarankan 150 m</span><span>200 m</span></div></div>` +
    `<button class="btn sm" data-sloc="${i}">${svg('target', 16)}Atau pakai lokasi saya sekarang</button></div>`;
}
function catatanTelat() {
  const st = P.d.set, m = st.jamMasuk.split(':'), t = +m[0] * 60 + +m[1] + (+st.tol || 0);
  return `Toleransi ${st.tol} menit: absen masuk setelah ${st.jamMasuk}${st.tol ? ' + ' + st.tol + ' menit' : ''} otomatis Terlambat. Contoh: pukul ${pad(Math.floor(t / 60) % 24)}:${pad(t % 60)}:01 tercatat Terlambat.`;
}
function gambar(contohSaja) {
  if (!EL) return; hapusPeta();
  const d = P.d, st = d.set, fld = (id, l, k, v, kecil, jam) => `<div class="fld"><label for="${id}">${l}</label><input id="${id}" ${jam ? 'type="text" inputmode="numeric" maxlength="5" placeholder="HH:MM" data-time="1"' : 'type="number"'} value="${esc(v)}" data-set="${k}"><small>${kecil}</small></div>`;
  EL.innerHTML = '<div class="setgrid"><div class="col">' +
    `<section class="card"><div class="admin"><div class="shield">${svg('shield', 26)}</div><div><span class="eyebrow" style="color:var(--primary)">Mode Administrator</span><br><b>${esc(S.user?.nama)}</b><div class="dim" style="font-size:14px">Hak akses penuh · diperiksa di server</div></div></div><div class="btnrow" style="margin-top:12px"><button class="btn sm" data-gk="1">${svg('key', 15)}Ganti kode saya</button></div></section>` +
    `<section class="card stack"><div class="row"><h2>${I('store', 18)}Toko dan Area Absen</h2><span class="badge">${d.toko.filter(s => s.on).length} aktif</span></div><div class="stack">${d.toko.map(tokoKartu).join('')}</div>` +
    `<button class="btn" data-addstore="1">${svg('plus', 18)}Tambah Toko</button><p class="cap" style="margin:0">Tiap toko punya titik dan radius sendiri. Admin tidak perlu datang ke toko: cukup cari lokasinya atau ketuk peta.</p></section>` +
    `<section class="card stack"><h2>${I('target', 18)}Mode Lokasi</h2><div class="seg" role="radiogroup" aria-label="Mode lokasi"><button role="radio" data-mode="tandai" aria-selected="${st.mode === 'tandai'}">Tandai di luar area</button><button role="radio" data-mode="tolak" aria-selected="${st.mode === 'tolak'}">Tolak di luar area</button></div>` +
    `<div class="note info">${svg('info', 18)}<span>${st.mode === 'tandai' ? 'Staff tetap bisa absen di mana pun. Baris di luar radius ditandai Di Luar Area untuk admin.' : 'Absen ditolak jika di luar radius semua toko. Pesan menampilkan jarak ke toko terdekat.'}</span></div></section>` +
    '</div><div class="col">' +
    `<section class="card stack"><h2>${I('clock', 18)}Aturan Jam Kerja</h2><div class="two">` + fld('sMasuk', 'Jam masuk', 'jamMasuk', st.jamMasuk, 'WIB', 1) + fld('sTol', 'Toleransi terlambat', 'tol', st.tol, 'menit') +
    fld('sBatas', 'Batas istirahat', 'batas', st.batas, 'menit') + fld('sAuto', 'Pulang otomatis', 'auto', st.auto, 'WIB, 24 jam. Untuk yang lupa pulang', 1) + fld('sBuka', 'Absen masuk dibuka', 'buka', st.buka ?? 60, 'menit sebelum jam masuk (0 = kapan saja)') + '</div>' +
    `<div class="note err">${svg('bell', 18)}<span id="lateNote">${esc(catatanTelat())}</span></div>` +
    `<div><div class="row" style="margin-bottom:8px"><span class="eyebrow">Hari kerja aktif</span><span class="eyebrow" style="color:var(--primary)" id="hariN">${st.hari.filter(Boolean).length} hari terpilih</span></div><div class="days">${HARI.map((h, i) => `<button class="chip" data-hari="${i}" aria-pressed="${!!st.hari[i]}">${h}</button>`).join('')}</div></div></section>` +
    jadwalKartu(d, fld) + staffKartu(d) +
    `</div></div><div class="savebar"><button class="btn primary" data-save="1">${svg('check', 22)}Simpan Perubahan</button></div>`;
  if (!contohSaja) d.toko.forEach((s, i) => petaToko(i));
}

/* ---------- peta (Leaflet + OpenStreetMap, dimuat saat menu dibuka) ---------- */
function leaflet() {
  return Lp ||= new Promise((ok, no) => {
    if (window.L) return ok(window.L);
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.append(c);
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.integrity = 'sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='; s.crossOrigin = ''; s.onload = () => ok(window.L); s.onerror = () => { Lp = null; no(); }; document.head.append(s);
  });
}
const gagalPeta = `<div class="mapfail">${svg('warn', 18)}<span>Peta tidak bisa dimuat. Pakai pencarian atau tempel koordinat.</span></div>`;
function hapusPeta() { Object.values(STM).forEach(o => { try { o.ro?.disconnect(); o.map.remove(); } catch (e) { /* abaikan */ } }); STM = {}; }
async function petaToko(i) {
  let L; try { L = await leaflet(); } catch (e) { const el = $('#smap' + i); if (el) el.innerHTML = gagalPeta; return; }
  const el = $('#smap' + i), s = P.d?.toko[i]; if (!el || !s || el._leaflet_id) return;
  try {
    const awal = P.d.toko.find(t => t.set), c = s.set ? [s.lat, s.lng] : (awal ? [awal.lat, awal.lng] : PUSAT);
    const map = L.map(el, { zoomControl: true, attributionControl: true, tap: false }).setView(c, s.set ? 17 : 13);
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap', referrerPolicy: 'strict-origin-when-cross-origin' }).addTo(map);
    const o = STM[i] = { map, L, marker: null, circle: null };
    P.d.toko.forEach((t, k) => { if (k !== i && t.set) L.circle([t.lat, t.lng], { radius: t.r, color: '#0f766e', weight: 1, opacity: .45, fillOpacity: .05, interactive: false }).addTo(map); });
    if (s.set) pasangPin(i);
    map.on('click', e => geser(i, e.latlng.lat, e.latlng.lng));
    // Peta ikut ukuran kotak setiap kali berubah (kotak sempat kecil saat dibuat = peta pecah-pecah)
    if (window.ResizeObserver) { o.ro = new ResizeObserver(() => map.invalidateSize()); o.ro.observe(el); }
    [0, 300, 1000].forEach(t => setTimeout(() => map.invalidateSize(), t));
  } catch (e) { el.innerHTML = gagalPeta; }
}
function pasangPin(i) {
  const o = STM[i], s = P.d.toko[i]; if (!o) return; const L = o.L;
  if (o.marker) o.marker.setLatLng([s.lat, s.lng]);
  else { o.marker = L.marker([s.lat, s.lng], { draggable: true, icon: L.divIcon({ className: '', html: PIN, iconSize: [34, 44], iconAnchor: [17, 43] }) }).addTo(o.map); o.marker.on('dragend', () => { const p = o.marker.getLatLng(); geser(i, p.lat, p.lng, true); }); }
  if (o.circle) { o.circle.setLatLng([s.lat, s.lng]); o.circle.setRadius(s.r); }
  else o.circle = L.circle([s.lat, s.lng], { radius: s.r, color: '#0f766e', weight: 2, dashArray: '6 5', fillColor: '#0f766e', fillOpacity: .12 }).addTo(o.map);
}
function geser(i, lt, ln, seret) {
  const s = P.d.toko[i]; s.lat = Math.round(lt * 1e6) / 1e6; s.lng = Math.round(ln * 1e6) / 1e6; s.set = true; P.d.dirty = true;
  pasangPin(i); if (!seret) STM[i]?.map.panTo([s.lat, s.lng]);
  const t = $('#sc' + i); if (t) t.textContent = 'Titik sekarang: ' + lat5(s.lat) + ', ' + lat5(s.lng);
}
function gambarToko(i) {
  const el = EL.querySelector(`[data-store="${i}"]`); if (!el) return;
  if (STM[i]) { try { STM[i].ro?.disconnect(); STM[i].map.remove(); } catch (e) { /* abaikan */ } delete STM[i]; }
  el.outerHTML = tokoKartu(P.d.toko[i], i); petaToko(i);
}
const koordinat = t => { const m = String(t).match(/(-?\d{1,3}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/); if (!m) return null; const a = +m[1], b = +m[2]; return Math.abs(a) <= 90 && Math.abs(b) <= 180 ? { lat: a, lng: b } : null; };
// Hanya kotak hasil yang digambar ulang (isian tetap fokus, bisa terus mengetik). Pilihan muncul sendiri saat mengetik.
const tampilQ = i => { const el = $('#qr' + i); if (el) el.innerHTML = qisi(i); const b = EL.querySelector(`[data-qgo="${i}"]`); if (b) b.disabled = Q.busy && Q.i === i; };
const SIMPAN_Q = {};
const pusat = () => { const a = P.d.toko.filter(t => t.set); return a.length ? { lat: a.reduce((x, t) => x + t.lat, 0) / a.length, lng: a.reduce((x, t) => x + t.lng, 0) / a.length } : {}; };   // tengah toko yang sudah ada
async function cari(i, diam) {
  const t = ($('#q' + i)?.value || '').trim(), no = ++tQ; Q = { i, t, res: null, busy: false, err: '' };
  if (t.length < 3) { tampilQ(i); return diam || toast('Pencarian terlalu pendek\nKetik minimal 3 huruf nama jalan, tempat, atau kota.', 'err'); }
  const k = koordinat(t); if (k) { Q.res = [{ n: 'Koordinat ' + k.lat.toFixed(5) + ', ' + k.lng.toFixed(5), ...k }]; return tampilQ(i); }
  if (SIMPAN_Q[t.toLowerCase()]) { Q.res = SIMPAN_Q[t.toLowerCase()]; return tampilQ(i); }
  Q.busy = true; tampilQ(i);
  let res = null, err = '';
  try {   // Google Maps lewat Apps Script foto (sama dengan aplikasi lama)
    const r = await (await fetch(CONFIG.FOTO_URL, { method: 'POST', body: JSON.stringify({ aksi: 'geo', tok: S.tok, q: t, ...pusat() }) })).json();
    if (r?.ok) res = r.data; else err = r?.pesan || '';
  } catch (e) { /* cadangan di bawah */ }
  if (!res) try {   // cadangan otomatis: OpenStreetMap
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=id&accept-language=id' + (pusat().lat ? `&viewbox=${pusat().lng - .3},${pusat().lat + .3},${pusat().lng + .3},${pusat().lat - .3}` : '') + '&q=' + encodeURIComponent(t));
    if (r.ok) res = (await r.json()).map(x => ({ n: x.display_name, lat: +x.lat, lng: +x.lon }));
  } catch (e) { /* abaikan */ }
  if (no !== tQ) return;   // sudah ada ketikan yang lebih baru
  if (res) SIMPAN_Q[t.toLowerCase()] = res; else Q.err = err || 'Pencarian belum bisa dipakai. Tempel koordinat atau ketuk peta.';
  Q.res = res; Q.busy = false; if (P.d) tampilQ(i);
}

function ketik(e) {
  const t = e.target, d = P.d; if (!d) return;
  if (t.dataset.q != null) { const i = +t.dataset.q; clearTimeout(ketik.h); ketik.h = setTimeout(() => cari(i, true), 600); return; }
  if (t.dataset.sr != null) { const i = +t.dataset.sr; d.toko[i].r = +t.value; d.dirty = true; $('#sr' + i).textContent = t.value + ' m'; STM[i]?.circle?.setRadius(+t.value); }
  else if (t.dataset.sn != null) { d.toko[+t.dataset.sn].n = t.value; d.dirty = true; }
  else if (t.dataset.time) { let v = t.value.replace(/[^0-9:]/g, ''); if (/^\d{2}$/.test(v) && e.inputType !== 'deleteContentBackward') v += ':'; t.value = v; }
  else if (t.dataset.set) { const k = t.dataset.set; d.set[k] = t.type === 'number' ? Math.max(0, +t.value || 0) : t.value.trim(); d.dirty = true; if (k === 'tol') $('#lateNote').textContent = catatanTelat(); }
}
function ubah(e) {
  const t = e.target; if (!P.d || !t.dataset.time) return; const k = t.dataset.set;
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(t.value)) { P.d.set[k] = t.value; P.d.dirty = true; if (k === 'jamMasuk') $('#lateNote').textContent = catatanTelat(); }
  else { t.value = P.d.set[k]; toast('Format jam salah\nIsi dengan format 24 jam HH:MM, contoh 08:00.', 'err'); }
}
function klik(e) {
  if (e.target.closest('[data-psretry]')) return muat();
  const t = e.target.closest('button,[data-hari]'); const d = P.d; if (!t || !d || d.contoh) return;
  if (klikStaf(t) || klikJadwal(t)) return;
  const ds = t.dataset;
  if (ds.qgo != null) cari(+ds.qgo);
  else if (ds.gk) P.alat?.kodeSheet();
  else if (ds.qpick) { const [i, k] = ds.qpick.split(':').map(Number), pl = Q.res[k], s = d.toko[i]; Q = { i: null, t: '', res: null, busy: false, err: '' };
    s.lat = Math.round(pl.lat * 1e6) / 1e6; s.lng = Math.round(pl.lng * 1e6) / 1e6; s.set = true; d.dirty = true; gambarToko(i);
    toast('Titik toko dipindahkan\n' + (s.n || 'Toko') + ' sekarang di ' + pl.n.slice(0, 70) + '. Tekan Simpan Perubahan untuk menyimpan.'); }
  else if (ds.son != null) { const i = +ds.son; d.toko[i].on = !d.toko[i].on; d.dirty = true; gambarToko(i); }
  else if (ds.sloc != null) { const j = +ds.sloc; t.disabled = true;
    navigator.geolocation.getCurrentPosition(p => { geser(j, p.coords.latitude, p.coords.longitude); gambarToko(j); toast('Titik toko dipindahkan\n' + (d.toko[j].n || 'Toko') + ' sekarang di lokasi Anda. Tekan Simpan Perubahan untuk menyimpan.'); },
      () => { t.disabled = false; toast('Lokasi belum terbaca\nIzinkan lokasi dan nyalakan GPS, lalu coba lagi.', 'err'); }, { enableHighAccuracy: true, timeout: 20000 }); }
  else if (ds.addstore) { d.toko.push({ id: null, n: 'Toko Baru', lat: null, lng: null, r: 150, on: true, set: false }); d.dirty = true; gambar();
    EL.querySelector(`[data-store="${d.toko.length - 1}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Toko baru ditambahkan\nIsi nama toko, lalu cari lokasinya.', 'info'); }
  else if (ds.mode) { d.set.mode = ds.mode; d.dirty = true; gambarUlang(); }
  else if (ds.hari != null) { const h = +ds.hari; d.set.hari[h] = d.set.hari[h] ? 0 : 1; d.dirty = true; t.setAttribute('aria-pressed', !!d.set.hari[h]); $('#hariN').textContent = d.set.hari.filter(Boolean).length + ' hari terpilih'; }
  else if (ds.save) simpan(t);
}
async function simpan(b) {
  const d = P.d, kosong = d.toko.find(s => !s.set);
  if (kosong) return toast('Titik toko belum ditentukan\n' + (kosong.n || 'Toko') + ': cari lokasinya atau ketuk peta dulu.', 'err');
  const balik = sibuk(b, 'Menyimpan…');
  try {
    await call('pengaturan_simpan', { p: { set: d.set, toko: d.toko.map(s => ({ id: s.id, n: s.n, lat: s.lat, lng: s.lng, r: s.r, on: s.on })) } });
    Q = { i: null, t: '', res: null, busy: false, err: '' }; await ambil(); gambarUlang();
    toast('Pengaturan berhasil disimpan\nSemua perubahan sudah tercatat.');
  } catch (e) { if (S.tok) { toast('Pengaturan belum tersimpan\n' + (e.pesan || 'Coba lagi.'), 'err'); balik(); } }
}
