// FITUR GAJI · Rumus kartu gaji & kasbon (disalin dari Penggajian.gs lama: kartuStaff_, barisKasbonKartu_, kasbonListDari_, tarifListDari_).
// Data mentah dari server (gaji_data / gaji_saya) → bentuk yang sama dengan jawaban aplikasi lama. Tidak ada aturan baru di sini.
import { ymdAdd, dow } from '../../js/ui.js';

const HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
const BLN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const kamisDari = t => ymdAdd(t, (3 - dow(t) + 7) % 7);
const tglPendek = t => { const p = t.split('-'); return (+p[2]) + ' ' + BLN[+p[1] - 1].slice(0, 3); };
const jumlah = a => a.reduce((x, c) => x + c.nominal, 0);

const dibayarSampai = (cic, id, P) => jumlah(cic.filter(c => c.kasbon === id && c.periode <= P));
const selesai = (k, cic, P) => (k.lunas && k.tglLunas && kamisDari(k.tglLunas) <= P) || dibayarSampai(cic, k.id, P) >= k.nominal;
const urutan = (kasbon, u) => kasbon.filter(k => k.u === u && !k.batal);   // server sudah mengurutkan (tanggal, urutan dibuat)

function barisKasbon(ctx, u, K) {
  const urut = urutan(ctx.kasbon, u), cic = ctx.cicilan.filter(c => c.u === u), Kp = ymdAdd(K, -7), out = [];
  urut.forEach((k, i) => {
    if (kamisDari(k.tgl) > K || selesai(k, cic, Kp)) return;
    const dibK = cic.filter(c => c.kasbon === k.id && c.periode === K), cicK = jumlah(dibK);
    const lainnya = jumlah(cic.filter(c => c.kasbon === k.id && c.periode !== K)), dibayar = dibayarSampai(cic, k.id, K), lunas = selesai(k, cic, K);
    out.push({ id: k.id, tgl: k.tgl, tglPendek: tglPendek(k.tgl), nominal: k.nominal, catatan: k.catatan,
      sebelum: dibayarSampai(cic, k.id, Kp), cicilan: cicK, adaCicilan: dibK.length > 0,
      sisa: lunas ? 0 : Math.max(0, k.nominal - dibayar), lunas, manual: lunas && dibayar < k.nominal,
      maks: Math.max(0, k.nominal - lainnya), tunggu: !lunas && urut.slice(0, i).some(j => !selesai(j, cic, K)) });
  });
  return out;
}

function tarifPada(list, t) { let v = null; (list || []).forEach(x => { if (x.berlaku <= t) v = x.nominal; }); return v; }

function kartuStaff(st, K, ctx, abs, items, libur) {
  const mulai = ymdAdd(K, -6), u = st.u, hari = [], sesuai = {};
  let pokok = 0, hadir = 0, telatKali = 0, telatMenit = 0, tanpaTarif = false;
  items.forEach(x => { if (x.jenis === 'harian') sesuai[x.nama.slice(0, 10)] = x; });
  for (let i = 0; i < 7; i++) {
    const tgl = ymdAdd(mulai, i), h = { tgl, nama: HARI[dow(tgl)], tglPendek: tglPendek(tgl), st: 'libur', gaji: 0, tanpaTarif: false, tarif: null, sesuai: false, ket: '' };
    if (!abs[tgl] && libur[u + tgl]) h.st = 'libur';
    else if (!abs[tgl] && (tgl > ctx.hariIni || (tgl === ctx.hariIni && ctx.jam < ctx.auto))) h.st = 'belum';
    else if (abs[tgl]) {
      const t = tarifPada(ctx.tarif[u], tgl); h.st = 'masuk'; hadir++; h.tarif = t;
      if (sesuai[tgl]) { h.sesuai = true; h.ket = sesuai[tgl].catatan || ''; h.gaji = sesuai[tgl].nominal; pokok += h.gaji; }
      else if (t == null) { h.tanpaTarif = true; tanpaTarif = true; }
      else { h.gaji = t; pokok += t; }
      if (abs[tgl].telat) { telatKali++; telatMenit += abs[tgl].menit; }
    }
    hari.push(h);
  }
  const jenis = j => items.filter(x => x.jenis === j), bonus = jenis('bonus'), kor = jenis('koreksi'), potLain = jenis('potlain'), potRow = jenis('potongan')[0] || null;
  const ringkas = x => ({ id: x.id, nama: x.nama, nominal: x.nominal, catatan: x.catatan });
  const potongan = potRow ? potRow.nominal : 0, baris = barisKasbon(ctx, u, K), cicilanK = jumlah(baris.map(b => ({ nominal: b.cicilan })));
  const kasbon = baris.length ? { baris, cicilan: cicilanK, adaCicilan: baris.some(b => b.adaCicilan), sisa: jumlah(baris.map(b => ({ nominal: b.sisa }))), lunas: baris.every(b => b.lunas) } : null;
  return { u, n: st.n, aktif: st.aktif, hari, hadir, pokok, telat: { kali: telatKali, menit: telatMenit }, tanpaTarif,
    potongan: { nominal: potongan, id: potRow ? potRow.id : '' }, bonus: bonus.map(ringkas), bonusTotal: jumlah(bonus),
    potLain: potLain.map(ringkas), potLainTotal: jumlah(potLain),
    koreksi: kor.length ? { judul: kor[0].nama || 'Koreksi periode sebelumnya', total: jumlah(kor), items: kor.map(x => ({ id: x.id, nominal: x.nominal, catatan: x.catatan })) } : null,
    kasbon, cicilan: cicilanK, total: pokok + jumlah(bonus) + jumlah(kor) - potongan - jumlah(potLain) - cicilanK };
}

function opsiBulan(berj, K) {
  const out = [], p = berj.split('-'); let y = +p[0], m = +p[1];
  for (let i = 0; i < 12; i++) {
    const b = y + '-' + (m < 10 ? '0' : '') + m;
    out.push({ bulan: b, k: kamisDari(b + '-01'), label: BLN[m - 1] + ' ' + y, terpilih: K.slice(0, 7) === b });
    if (--m === 0) { m = 12; y--; }
  }
  return out;
}

// D = jawaban server. admin: dengan daftar bulan + data tab Kasbon & Tarif.
export function susun(D, admin) {
  const nama = {}, staf = D.staf.map(s => (nama[s.id] = { u: s.u, n: s.n, aktif: s.aktif }));
  const U = id => (nama[id] || {}).u, K = D.k;
  const tarif = {}; D.tarif.forEach(x => (tarif[U(x.s)] ||= []).push({ berlaku: x.b, nominal: x.n }));
  const ctx = { hariIni: D.hariIni, jam: D.jam, auto: D.auto, tarif,
    kasbon: D.kasbon.map(k => ({ id: k.id, u: U(k.s), tgl: k.t, nominal: k.n, catatan: k.c, lunas: k.lunas, batal: k.batal, tglLunas: k.tl || '' })),
    cicilan: D.cicilan.map(c => ({ u: U(c.s), periode: c.p, nominal: c.n, kasbon: c.kb })) };
  const abs = {}, libur = {}, item = {};
  D.absen.forEach(a => ((abs[U(a.s)] ||= {})[a.t] = { telat: a.m > 0, menit: a.m > 0 ? a.m : 0 }));
  D.libur.forEach(l => (libur[U(l.s) + l.t] = 1));
  D.item.forEach(x => (item[U(x.s)] ||= []).push({ id: x.id, jenis: x.j, nama: x.nm, nominal: x.n, catatan: x.c }));
  const kartu = staf.filter(st => !admin || st.aktif || abs[st.u] || item[st.u]).map(st => kartuStaff(st, K, ctx, abs[st.u] || {}, item[st.u] || [], libur));
  const d = { k: K, mulai: D.mulai, berjalan: D.berjalan, prev: ymdAdd(K, -7), next: K < D.berjalan ? ymdAdd(K, 7) : null,
    arsip: !!D.beku, dibayar: D.dibayar, status: D.dibayar ? 'Sudah dibayar' : 'Belum dibayar', kartu };
  if (!admin) return d;
  d.bulan = opsiBulan(D.berjalan, K);
  d.kb = kasbonList(staf, ctx, D.berjalan);
  d.tr = { hariIni: D.hariIni, daftar: staf.map(s => { const l = tarif[s.u] || []; return { u: s.u, n: s.n, aktif: s.aktif, sekarang: tarifPada(l, D.hariIni), tarif: l.slice().reverse() }; }) };
  return d;
}

function kasbonList(staf, ctx, berj) {
  const out = [];
  staf.forEach(st => {
    const urut = urutan(ctx.kasbon, st.u); if (!urut.length) return;
    const cic = ctx.cicilan.filter(c => c.u === st.u); let total = 0, sisaT = 0, buka = false;
    const daftar = urut.map(k => {
      const dibayar = dibayarSampai(cic, k.id, berj), lunas = selesai(k, cic, berj), sisa = lunas ? 0 : Math.max(0, k.nominal - dibayar);
      total += k.nominal; sisaT += sisa; if (!lunas) buka = true;
      return { id: k.id, tgl: k.tgl, nominal: k.nominal, catatan: k.catatan, lunas, manual: k.lunas, tglLunas: k.tglLunas, dibayar, sisa,
        diputihkan: k.lunas ? Math.max(0, k.nominal - dibayar) : 0,
        cicilan: cic.filter(c => c.kasbon === k.id && c.nominal > 0).sort((a, b) => (a.periode < b.periode ? -1 : 1)).map(c => ({ periode: c.periode, nominal: c.nominal })) };
    });
    out.push({ u: st.u, n: st.n, aktif: st.aktif, total, sisa: sisaT, status: buka ? 'Berjalan' : 'Lunas', daftar });
  });
  out.sort((a, b) => ((a.status === 'Lunas') !== (b.status === 'Lunas') ? (a.status === 'Lunas' ? 1 : -1) : a.n.localeCompare(b.n)));
  return { daftar: out, berjalan: berj };
}
