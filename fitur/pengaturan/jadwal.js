// FITUR PENGATURAN · kartu Telegram, Salinan & Arsip: jam ringkasan, info libur besok, Chat ID + tes, ID Google Sheet salinan,
// status jadwal otomatis, isi database, riwayat arsip. Tes Telegram lewat penerima foto (Apps Script, aksi 'tgtes').
import { S, setSesi, buka } from '../../js/inti.js';
import { CONFIG } from '../../js/config.js';
import { esc, svg, I, toast, sibuk } from '../../js/ui.js';
import { P } from './pengaturan.js';

const NAMA = { TELEGRAM: 'Pesan Telegram', SALINAN_SHEET: 'Salinan Google Sheet', ARSIP: 'Arsip', JADWAL: 'Jadwal otomatis', TANGGAL_MERAH: 'Tanggal merah', PINDAH_DATA: 'Pindah data' };
// Semua kegagalan proses otomatis (7 hari terakhir) tampil di sini, tidak ada yang gagal diam-diam.
function masalahKartu(d) {
  const t = d.tunda && !d.tunda.siap ? `<div class="note err">${svg('warn', 18)}<span><b>Arsip ${esc(d.tunda.bulan)} tertunda.</b> Penyebab: ${esc(d.tunda.sebab)}. Cara memperbaiki: buka menu Gaji, pilih periode itu, tekan "Tandai sudah dibayar".</span></div>` : '';
  const m = (d.masalah || []).map(a => `<div class="note err">${svg('warn', 18)}<span><b>${esc(NAMA[a.aksi] || a.aksi)} gagal</b> · ${esc(a.waktu)} WIB<br>${esc(a.ket || '')}</span></div>`).join('');
  return `<div><span class="eyebrow">Masalah sistem (7 hari terakhir)</span>${t || m ? '<div class="stack" style="gap:6px;margin-top:8px">' + t + m + '</div>' : `<div class="note info" style="margin-top:8px">${svg('checkc', 18)}<span>Tidak ada masalah. Semua proses otomatis berjalan normal.</span></div>`}</div>`;
}
export function jadwalKartu(d, fld) {
  const st = d.set, menit = d.jadwal ? Math.round((Date.now() - new Date(d.jadwal.replace(' ', 'T') + ':00+07:00')) / 60000) : null;
  const jalan = menit != null && menit <= 5, isi = d.isi || { mb: 0, persen: 0 };
  return `<section class="card stack"><h2>${I('send', 18)}Telegram, Salinan, dan Arsip</h2>` +
    (jalan ? `<div class="note info">${svg('checkc', 18)}<span>Jadwal otomatis aktif (terakhir jalan ${esc(d.jadwal.slice(11))} WIB): pulang otomatis, pesan Telegram, salinan Sheet jam 21.00, arsip (Supabase menyimpan 6 bulan terakhir).</span></div>`
      : `<div class="note err">${svg('warn', 18)}<span>${d.jadwal ? 'Jadwal otomatis berhenti sejak ' + esc(d.jadwal) + ' WIB.' : 'Jadwal otomatis belum dipasang.'} Pulang otomatis, Telegram, dan salinan tidak jalan. Di Apps Script "Absen Vijaya Foto", jalankan pasangJadwal sekali.</span></div>`) +
    (d.tgSiap || !st.chatId ? '' : `<div class="note err">${svg('warn', 18)}<span>Token bot Telegram belum diisi di Script Properties (BOT_TOKEN) Apps Script "Absen Vijaya Foto", jadi pesan belum bisa terkirim.</span></div>`) +
    '<div class="two">' + fld('sLap', 'Jam ringkasan harian', 'laporan', st.laporan, 'WIB, 24 jam. Dikirim tiap hari kerja', 1) +
    fld('sLb', 'Jam info libur besok', 'liburBesok', st.liburBesok, 'WIB, 24 jam. Dikirim tiap hari, juga bila tidak ada yang libur', 1) +
    `<div class="fld"><label for="sChat">Chat ID admin</label><input id="sChat" type="text" inputmode="numeric" value="${esc(st.chatId)}" data-set="chatId" style="font-size:16px"><small>Kosong = Telegram belum dipakai</small></div></div>` +
    `<div><button class="btn sm" data-tgtest="1">${svg('send', 15)}Kirim pesan tes Telegram</button><p class="cap" style="margin:6px 0 0">Memakai Chat ID di atas, tidak perlu disimpan dulu. Pesan tes akan masuk ke Telegram Anda.</p></div>` +
    `<div class="fld"><label for="sSheet">ID Google Sheet salinan</label><input id="sSheet" type="text" value="${esc(st.sheetId)}" data-set="sheetId" style="font-size:16px"><small>Salinan semua data dibuat tiap jam 21.00 (satu tab per bulan). Token bot disimpan di server, tidak tampil di sini.</small></div>` +
    `<div><div class="row" style="margin-bottom:6px"><span class="eyebrow">Isi database</span><b>${esc(isi.mb)} MB · ${esc(isi.persen)}%</b></div><div style="height:8px;border-radius:99px;background:var(--s-highest);overflow:hidden"><div style="height:100%;width:${Math.min(100, +isi.persen || 0)}%;background:${isi.persen >= 70 ? 'var(--err)' : 'var(--primary)'}"></div></div><p class="cap" style="margin:6px 0 0">Batas gratis 500 MB. Foto selfie disimpan di Google Drive, bukan di sini.</p></div>` +
    masalahKartu(d) +
    `<div><span class="eyebrow">Laporan salinan harian</span>${d.salinan?.length ? '<div class="stack" style="gap:6px;margin-top:8px">' + d.salinan.map(a =>
      `<div class="note ${a.ok ? 'info' : 'err'}">${svg(a.ok ? 'checkc' : 'warn', 18)}<span><b>${a.ok ? 'Berhasil' : 'Gagal'}</b> · ${esc(a.waktu)} WIB<br>${esc(a.ket)}</span></div>`).join('') + '</div>'
      : `<p class="cap" style="margin:6px 0 0">${st.sheetId ? 'Belum ada salinan. Salinan pertama dibuat otomatis jam 21.00.' : 'Isi ID Google Sheet salinan di atas supaya salinan harian jalan.'}</p>`}</div>` +
    `<div><span class="eyebrow">Riwayat arsip</span>${d.arsip?.length ? '<div class="stack" style="gap:6px;margin-top:8px">' + d.arsip.map(a =>
      `<div class="note ${a.ok ? 'info' : 'err'}">${svg(a.ok ? 'archive' : 'warn', 18)}<span><b>${esc(a.bulan)}</b> · ${esc(a.waktu)} WIB<br>${esc(a.ket)}</span></div>`).join('') + '</div>'
      : '<p class="cap" style="margin:6px 0 0">Belum ada arsip. Supabase menyimpan 6 bulan terakhir. Tiap malam jam 21.00, bulan tertua yang sudah lewat 6 bulan dipindah ke Google Sheet, asal semua periode gajinya sudah ditandai sudah dibayar. Hasilnya dikirim ke Telegram. Riwayat bulan itu tetap bisa dibuka (bertanda ARSIP).</p>'}</div></section>`;
}

export function klikJadwal(t) {
  if (!t.dataset.tgtest) return false;
  tes(t); return true;
}
async function tes(b) {
  const chat = String(P.d.set.chatId || '').trim();
  if (!chat) return toast('Chat ID belum diisi\nIsi nomor chat Telegram Anda di kolom Chat ID, lalu coba lagi.', 'err');
  if (!/^-?\d{4,20}$/.test(chat)) return toast('Chat ID tidak valid\nChat ID hanya berisi angka (boleh diawali tanda minus).', 'err');
  const balik = sibuk(b, 'Mengirim…'), ctl = new AbortController(), w = setTimeout(() => ctl.abort(), 30000);
  try {
    const r = await (await fetch(CONFIG.FOTO_URL, { method: 'POST', signal: ctl.signal, body: JSON.stringify({ aksi: 'tgtes', tok: S.tok, chat }) })).json();
    if (r?.ok) toast('Pesan tes terkirim\nCek Telegram Anda.');
    else if (r?.kode === 'SESI') { setSesi(null, null); buka('login'); toast('Sesi habis\nSilakan masuk lagi.', 'warn'); }
    else toast('Pesan tes belum terkirim\n' + (r?.pesan || 'Coba lagi.'), 'err');
  } catch (e) { toast('Pesan tes belum terkirim\nServer tidak menjawab. Periksa sinyal lalu coba lagi.', 'err'); }
  finally { clearTimeout(w); balik(); }
}
