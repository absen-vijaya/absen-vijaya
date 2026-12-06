// INTI · Lapisan data: SATU-SATUNYA pintu ke server.
// Semua fitur memanggil panggil('nama_fungsi', {...}). Jawaban server selalu {ok,data} atau {ok:false,kode,pesan}.
import { CONFIG } from './config.js';

export async function panggil(fn, args = {}) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), CONFIG.BATAS_TUNGGU_MS);
  let r;
  try {
    r = await fetch(`${CONFIG.SUPABASE_URL}/rest/v1/rpc/${fn}`, {
      method: 'POST', signal: ctl.signal,
      headers: { apikey: CONFIG.SUPABASE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify(args)
    });
  } catch (e) {
    throw { kode: 'JARINGAN', pesan: e.name === 'AbortError' ? 'Server tidak menjawab. Periksa sinyal lalu coba lagi.' : 'Koneksi bermasalah. Periksa sinyal lalu coba lagi.' };
  } finally { clearTimeout(t); }
  let j = null; try { j = await r.json(); } catch (e) { /* jawaban kosong */ }
  if (!r.ok || !j) throw { kode: 'SERVER', pesan: 'Terjadi gangguan di server. Coba lagi sebentar lagi.' };
  if (!j.ok) throw { kode: j.kode || 'ERR', pesan: j.pesan || 'Permintaan ditolak.' };
  return j.data;
}
