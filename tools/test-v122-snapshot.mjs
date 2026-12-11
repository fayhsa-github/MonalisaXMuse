// Verifikasi API vs SQL v1.22 pada salinan DB lama (snapshot / terintegrasi-admin).
// Jalankan: node tools/test-v122-snapshot.mjs [BASE]
// Membandingkan angka API dengan angka SQL yang dihitung terpisah (lihat CATATAN-PENGUJIAN.md).
const BASE = process.argv[2] || process.env.BASE || 'http://localhost:3101';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
async function main() {
  const jar = {};
  async function req(method, path, body) {
    const h = { 'Content-Type': 'application/json' };
    if (jar.cookie) h.Cookie = jar.cookie;
    const r = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie');
    if (sc) jar.cookie = sc.split(';')[0];
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  const login = await req('POST', '/api/login', { username: 'admin', password: 'admin123' });
  cek('login admin', login.ok, JSON.stringify(login.body));

  console.log('== Dashboard (agregat, global) ==');
  const d = await req('GET', '/api/dashboard');
  // Deteksi seed contoh: DB ekspor lama tanpa tabel users menjalankan seed
  // (3 klien contoh id 1-3); DB terintegrasi sudah punya users sehingga
  // seed tidak jalan — ekspektasi menyesuaikan (angka SQL dasar sama).
  const seedK = await req('GET', '/api/klien/1');
  const SEED = (seedK.ok && seedK.body && seedK.body.is_contoh) ? 1 : 0;
  const EXP = { total: 9691 + 3 * SEED, aktif: 2589 + 2 * SEED, berakhir: 7102 + SEED, belum: 1224 + SEED };
  console.log('  seed contoh:', SEED ? 'ada (+3)' : 'tidak ada (DB terintegrasi)', 'ekspektasi:', JSON.stringify(EXP));
  console.log('  dashboard:', JSON.stringify({ total: d.body.totalKlien, aktif: d.body.klienAktif, berakhir: d.body.klienBerakhir, terverifikasi: d.body.klienAktifTerverifikasi, jalan: d.body.litmasJalan }));
  cek(`totalKlien ${EXP.total} (9691 + 3 seed bila ada)`, d.ok && d.body.totalKlien === EXP.total, JSON.stringify(d.body.totalKlien));
  cek(`klienAktif ${EXP.aktif} (2589 SQL + 2 seed aktif bila ada)`, d.ok && d.body.klienAktif === EXP.aktif, JSON.stringify(d.body.klienAktif));
  cek(`klienBerakhir ${EXP.berakhir} (7102 SQL + 1 seed bila ada)`, d.ok && d.body.klienBerakhir === EXP.berakhir, JSON.stringify(d.body.klienBerakhir));
  cek('klienAktifTerverifikasi 0 (data lama)', d.ok && d.body.klienAktifTerverifikasi === 0, JSON.stringify(d.body.klienAktifTerverifikasi));
  cek('litmasJalan 9 (SQL: 826 lama − 817 lalu = 9 tanpa tahun)', d.ok && d.body.litmasJalan === 9, JSON.stringify(d.body.litmasJalan));

  console.log('== Filter keaktifan tiga keadaan ==');
  const fA = await req('GET', '/api/klien?keaktifan=aktif&limit=1');
  const fB = await req('GET', '/api/klien?keaktifan=berakhir&limit=1');
  const fN = await req('GET', '/api/klien?keaktifan=belum_aktif&limit=1');
  console.log('  filter totals:', JSON.stringify({ aktif: fA.body.total, berakhir: fB.body.total, belum_aktif: fN.body.total }));
  cek(`filter aktif total ${EXP.aktif}`, fA.ok && fA.body.total === EXP.aktif, JSON.stringify(fA.body.total));
  cek('filter berakhir total 5878 (pernah PASCA)', fB.ok && fB.body.total === 5878, JSON.stringify(fB.body.total));
  cek(`filter belum_aktif total ${EXP.belum} (1224 SQL + 1 seed bila ada)`, fN.ok && fN.body.total === EXP.belum, JSON.stringify(fN.body.total));
  cek('aktif+berakhir+belum_aktif = totalKlien', (fA.body.total + fB.body.total + fN.body.total) === d.body.totalKlien);
  const rowBa = (fN.body.rows || [])[0];
  cek('baris belum_aktif: keaktifan belum_aktif', !!rowBa && rowBa.keaktifan === 'belum_aktif', JSON.stringify(rowBa && rowBa.keaktifan));

  console.log('== Litmas lalu (dianggap_selesai / status_tampilan) ==');
  const l26 = await req('GET', '/api/litmas?limit=5&tahun=2026');
  const r26 = (l26.body.rows || []);
  cek('litmas 2026: semua baris dianggap_selesai 1 + status_tampilan Selesai', r26.length > 0 && r26.every(x => x.dianggap_selesai === 1 && x.status_tampilan === 'Selesai'), JSON.stringify(r26.slice(0, 2).map(x => ({ s: x.status, d: x.dianggap_selesai, st: x.status_tampilan }))));
  const lT = await req('GET', '/api/litmas?limit=5&tahun=tanpa');
  const rT = (lT.body.rows || []);
  cek('litmas tanpa tahun: dianggap_selesai 0 + status_tampilan = status', rT.length > 0 && rT.every(x => x.dianggap_selesai === 0 && x.status_tampilan === x.status), JSON.stringify(rT.slice(0, 2).map(x => ({ s: x.status, d: x.dianggap_selesai, st: x.status_tampilan }))));
  const l26d = await req('GET', '/api/litmas/' + r26[0].id);
  cek('detail litmas 2026: dianggap_selesai 1 + status_tampilan Selesai, status baris tetap', l26d.ok && l26d.body.dianggap_selesai === 1 && l26d.body.status_tampilan === 'Selesai', JSON.stringify({ s: l26d.body.status, st: l26d.body.status_tampilan }));

  console.log('== Peta + laporan (agregat) ==');
  const peta = await req('GET', '/api/peta-sebaran');
  cek(`peta: aktif ${EXP.aktif}, total ${EXP.total}`, peta.ok && peta.body.aktif === EXP.aktif && peta.body.total === EXP.total, JSON.stringify({ a: peta.body.aktif, t: peta.body.total }));
  const lap = await req('GET', '/api/laporan');
  cek(`laporan: klienAktif ${EXP.aktif}, klienBerakhir ${EXP.berakhir}`, lap.ok && lap.body.klienAktif === EXP.aktif && lap.body.klienBerakhir === EXP.berakhir, JSON.stringify({ a: lap.body.klienAktif, b: lap.body.klienBerakhir }));

  console.log(`\nHASIL: ${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('ERROR:', e); process.exit(1); });
