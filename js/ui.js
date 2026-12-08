// INTI · Perkakas tampilan aplikasi lama (ikon, dialog, toast, format waktu). Disalin dari JS_Inti lama.
// Dipakai menu-menu yang tampilannya sama dengan aplikasi lama. Cara pakai fungsi di sini jangan diganti.
import { esc } from './inti.js';
export { esc };
export const $ = (s, r) => (r || document).querySelector(s);
export const $$ = (s, r) => [...(r || document).querySelectorAll(s)];
export const pad = n => (n < 10 ? '0' : '') + n;
export const sleep = ms => new Promise(r => setTimeout(r, ms));
export function uuid() { try { return crypto.randomUUID(); } catch (e) { let s = ''; for (let i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16); return s.replace(/(.{8})(.{4})(.{4})(.{4})(.{12})/, '$1-$2-$3-$4-$5'); } }
export function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
export function lsSet(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* diblokir */ } }
// Kode acak penanda HP ini (bukan data pribadi), untuk tanda "HP berbeda dari biasanya".
export function devId() { let v = lsGet('av_dev'); if (!v) { v = uuid(); lsSet('av_dev', v); if (lsGet('av_dev') !== v) return ''; } return v; }

/* ---------- ikon (SVG, sama di semua perangkat) ---------- */
export const IC={star:'<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L12 16.9l-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z"/>',
user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-8 8-8s8 3.6 8 8"/>',
lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/><path d="M12 15.5v2"/>',
pin:'<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
history:'<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/>',
users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.8 0 4.5 1.8 4.5 4.5"/>',
sliders:'<path d="M4 6h8M18 6h2M4 12h2M12 12h8M4 18h10M20 18h0"/><circle cx="15" cy="6" r="2.2"/><circle cx="9" cy="12" r="2.2"/><circle cx="17" cy="18" r="2.2"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
camera:'<path d="M4 8h3l2-2.5h6L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
coffee:'<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/><path d="M8 3v3M12 3v3"/>',
timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
logout:'<path d="M9 4H5v16h4"/><path d="M16 8l4 4-4 4M20 12H9"/>',
login:'<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h11"/>',
check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
checkc:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
warn:'<path d="M12 3.5l10 17.5H2z"/><path d="M12 10v5M12 18h.01"/>',
send:'<path d="M21 3L3 11l7 3 3 7z"/><path d="M10 14l11-11"/>',
archive:'<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
x:'<path d="M6 6l12 12M18 6L6 18"/>',
target:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
store:'<path d="M3 9l2-5h14l2 5"/><path d="M5 9v11h14V9"/><path d="M10 20v-6h4v6"/>',
back:'<path d="M9 5h11v14H9L3 12z"/><path d="M12.5 9.5l5 5M17.5 9.5l-5 5"/>',
chev:'<path d="M9 6l6 6-6 6"/>',
pencil:'<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
refresh:'<path d="M20 11a8 8 0 0 0-14-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14 4l2-2"/><path d="M20 20v-5h-5"/>',
db:'<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
cup:'<path d="M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 11h2a2 2 0 0 1 0 4h-2"/>',
face:'<circle cx="12" cy="9" r="4"/><path d="M5 21c0-4 3.1-6.5 7-6.5s7 2.5 7 6.5"/>',
sheet:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M10 9v12"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
list:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
chevl:'<path d="M15 6l-6 6 6 6"/>',
dl:'<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
search:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>'
};
export const svg = (n, s) => '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[n] || '') + '</svg>';
export const I = (n, s) => '<span class="i" aria-hidden="true">' + svg(n, s || 18) + '</span>';
export const LOGO = '<img class="logo" src="ikon/logo.webp" alt="Logo Vijaya Pets dan Birdshop">';
// Ikon loading jarum matahari (sama dengan aplikasi lama): dipasang otomatis ke setiap .spin
let JARUM = '<svg viewBox="0 0 20 20" aria-hidden="true">';
for (let i = 0; i < 12; i++) JARUM += '<rect x="9.2" y="1" width="1.6" height="5" rx=".8" transform="rotate(' + (i * 30) + ' 10 10)" style="animation-delay:' + (i / 12 - 1).toFixed(3) + 's"/>';
JARUM += '</svg>';
export function pasangJarum(root) { root.querySelectorAll('.spin:not([data-j])').forEach(s => { s.setAttribute('data-j', '1'); s.innerHTML = JARUM; }); }

/* ---------- waktu WIB (diselaraskan dengan jam server) ---------- */
export const fT = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
export const fD = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const wib = ms => fT.format(new Date(ms)).replace(/^24/, '00');
export const hm = t => String(t || '').slice(0, 5);
export const ymdWib = ms => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date(ms));
export function ymdAdd(tgl, n) { const p = tgl.split('-'), d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2] + n)); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }
export function dow(tgl) { const p = tgl.split('-'); return (new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])).getUTCDay() + 6) % 7; }

/* ---------- toast, dialog tengah, sheet ---------- */
let toastT;
export function toast(msg, kind) {
  const el = $('#atoast'); if (!el) return;
  const p = String(msg).split('\n'), ic = { err: 'x', warn: 'warn', info: 'info' }[kind] || 'check';
  el.className = kind || '';
  el.innerHTML = '<span class="ti">' + svg(ic, 30) + '</span><span class="tx"><b>' + esc(p[0]) + '</b>' + (p[1] ? '<small>' + esc(p[1]) + '</small>' : '') + '</span>';
  void el.offsetWidth; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 4600);
}
export function sibuk(b, t) {
  const old = b.innerHTML; b.disabled = true; b.classList.add('loading'); b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="spin"></span>' + esc(t || 'Menyimpan…');
  return () => { if (!document.body.contains(b)) return; b.disabled = false; b.classList.remove('loading'); b.removeAttribute('aria-busy'); b.innerHTML = old; };
}
let dlgT, DLGN = 0;
export function closeDlg() { clearTimeout(dlgT); const w = $('#dlgwrap'); if (w) { w.hidden = true; $('#dlg').innerHTML = ''; } }
export function dlg(o) {
  clearTimeout(dlgT); DLGN++;
  const ic = { ok: 'check', ask: 'warn', err: 'x' }[o.kind || 'ok'];
  $('#dlg').innerHTML = '<div class="dico ' + (o.kind || 'ok') + '">' + svg(ic, 54) + '</div><h3>' + esc(o.title) + '</h3>' + (o.text ? '<p>' + esc(o.text) + '</p>' : '') +
    (o.btns ? '<div class="btnrow">' + o.btns.map((b, i) => '<button class="btn flex1' + (b.primary ? ' primary' : '') + '" data-dbtn="' + i + '">' + esc(b.t) + '</button>').join('') + '</div>' : '');
  $('#dlgwrap').hidden = false;
  $('#dlg').onclick = e => {
    const b = e.target.closest('[data-dbtn]'); if (!b || b.disabled) return;
    const f = o.btns[+b.getAttribute('data-dbtn')].fn; if (!f) { closeDlg(); return; }
    const n = DLGN, r = f();
    if (r && typeof r.then === 'function') { $$('#dlg button').forEach(x => (x.disabled = true)); sibuk(b, 'Memproses…'); const fin = () => { if (DLGN === n) closeDlg(); }; r.then(fin, fin); }
    else if (DLGN === n) closeDlg();
  };
  const f = $('#dlg button'); if (f) setTimeout(() => { try { f.focus(); } catch (e) { /* abaikan */ } }, 30);
  if (o.auto) dlgT = setTimeout(closeDlg, o.auto);
  $('#dlgwrap').onclick = e => { if (e.target.id === 'dlgwrap') closeDlg(); };
}
export function openSheet(html) { $('#sheet').innerHTML = html; $('#sheetwrap').hidden = false; const f = $('#sheet input,#sheet button'); if (f) setTimeout(() => { try { f.focus(); } catch (e) { /* abaikan */ } }, 30); }
export function closeSheet() { const w = $('#sheetwrap'); if (w) { w.hidden = true; $('#sheet').innerHTML = ''; } }

/* ---------- data bersama halaman (diisi menu Absen dari server; dibaca menu lain) ---------- */
export const A = { off: 0, set: {}, toko: [], day: { state: 'belum' }, tgl: '', tutup: false, libur: false, wajib: [], lastLoad: 0, page: '' };
export const nowMs = () => Date.now() + A.off;

/* ---------- titik merah di menu (mis. Bintang baru, tanggal WAJIB MASUK baru) ---------- */
export function titikMenu(k, on) {
  const a = document.querySelector('#navin a[data-go="' + k + '"]'); if (!a) return;
  const d = a.querySelector('.nd');
  if (on && !d) a.insertAdjacentHTML('beforeend', '<i class="nd" aria-hidden="true"></i>'); else if (!on && d) d.remove();
}

// (1.6.2) Jadikan isi contoh sebagai bayangan loading: tiap anak langsung di el diberi kelas skel (kecuali yang cocok dengan `kecuali`, mis. tab).
// Tampilan asli dipakai apa adanya, jadi saat data datang posisi semua bagian sama persis.
export function bayangan(el, kecuali) {
  [...el.children].forEach(c => { if (!(kecuali && c.matches(kecuali))) { c.classList.add('skel'); c.setAttribute('aria-hidden', 'true'); } });
  el.insertAdjacentHTML('afterbegin', '<span class="sr">Memuat…</span>');
}
