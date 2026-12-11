// Verifikasi v1.22 tambahan 09:08 / 09:11-09:13 / 09:16 pada salinan DB lama.
// Jalankan: node tools/test-v122-0916.mjs [BASE]
// - 09:16: perKategori Beranda + filter kecamatan/PK (Klien) & kategori/
//   kecamatan/jenis Litmas + lencana kategori per baris + strip ringkasan.
// - 09:08: no_register_lama tampil + lencana CONTOH hanya bila is_contoh 1.
// - 09:11/09:12: footer pendek, satu sumber, dropdown user.
// - 09:13: sapuan keamanan (tidak ada detail internal di teks tampil).
const BASE = process.argv[2] || process.env.BASE || 'http://localhost:3101';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
async function main() {
  const jar = {};
  async function req(method, path, body, raw = false) {
    const h = { 'Content-Type': 'application/json' };
    if (jar.cookie) h.Cookie = jar.cookie;
    const r = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie');
    if (sc) jar.cookie = sc.split(';')[0];
    if (raw) return { status: r.status, ok: r.ok, text: await r.text() };
    return { status: r.status, ok: r.ok, body: await r.json().catch(() => ({})) };
  }
  const login = await req('POST', '/api/login', { username: 'admin', password: 'admin123' });
  cek('login admin', login.ok, JSON.stringify(login.body));

  console.log('== 09:16 — perKategori Beranda (API vs agregat) ==');
  const d = await req('GET', '/api/dashboard');
  const pk16 = d.body.perKategori;
  console.log('  perKategori:', JSON.stringify(pk16));
  cek('perKategori ada (Dewasa + Anak)', !!pk16 && !!pk16.Dewasa && !!pk16.Anak, JSON.stringify(pk16));
  cek('Dewasa.total + Anak.total = totalKlien', pk16 && (pk16.Dewasa.total + pk16.Anak.total) === d.body.totalKlien, JSON.stringify(pk16 && [pk16.Dewasa.total, pk16.Anak.total, d.body.totalKlien]));
  cek('Dewasa.aktif + Anak.aktif = klienAktif', pk16 && (pk16.Dewasa.aktif + pk16.Anak.aktif) === d.body.klienAktif, JSON.stringify(pk16 && [pk16.Dewasa.aktif, pk16.Anak.aktif, d.body.klienAktif]));
  cek('Dewasa.berakhir + Anak.berakhir = klienBerakhir', pk16 && (pk16.Dewasa.berakhir + pk16.Anak.berakhir) === d.body.klienBerakhir, JSON.stringify(pk16 && [pk16.Dewasa.berakhir, pk16.Anak.berakhir, d.body.klienBerakhir]));
  cek('per kategori: aktif + berakhir = total', pk16 && (pk16.Dewasa.aktif + pk16.Dewasa.berakhir) === pk16.Dewasa.total && (pk16.Anak.aktif + pk16.Anak.berakhir) === pk16.Anak.total, JSON.stringify(pk16));

  console.log('== 09:16 — filter Klien: kecamatan + PK + strip perKategori ==');
  const k5 = await req('GET', '/api/klien?limit=50');
  const contohKec = (k5.body.rows || []).find(r => r.kecamatan_id);
  // Semua 9.691 klien impor snapshot ber-pk_id NULL; hanya 3 klien contoh
  // seed (id 1-3, halaman terakhir) yang punya pk_id.
  const kLast = await req('GET', '/api/klien?limit=50&page=194');
  const contohPk = (kLast.body.rows || []).find(r => r.pk_id);
  if (contohKec) {
    const fKec = await req('GET', `/api/klien?kecamatan=${contohKec.kecamatan_id}&limit=1`);
    const allKec = await req('GET', `/api/klien?kecamatan=${contohKec.kecamatan_id}`);
    const nAll = (allKec.body.rows || allKec.body || []).length;
    console.log('  kecamatan', contohKec.kecamatan_id, 'paged total:', fKec.body.total, 'unpaged rows:', nAll, 'perKategori:', JSON.stringify(fKec.body.perKategori));
    cek('filter kecamatan: total paged = jumlah baris tanpa paging', fKec.ok && fKec.body.total === nAll && nAll > 0, JSON.stringify({ t: fKec.body.total, n: nAll }));
    cek('filter kecamatan: semua baris berkecamatan itu', (allKec.body.rows || allKec.body || []).every(r => String(r.kecamatan_id) === String(contohKec.kecamatan_id)), '');
    cek('strip klien: Dewasa+Anak perKategori = total filter kecamatan', fKec.body.perKategori && (fKec.body.perKategori.Dewasa + fKec.body.perKategori.Anak) === fKec.body.total, JSON.stringify(fKec.body.perKategori));
  } else { cek('ada klien berkecamatan untuk uji filter', false, 'semua 5 baris pertama tanpa kecamatan_id'); }
  if (contohPk) {
    const fPk = await req('GET', `/api/klien?pk=${contohPk.pk_id}&limit=1`);
    const allPk = await req('GET', `/api/klien?pk=${contohPk.pk_id}`);
    const nAll = (allPk.body.rows || allPk.body || []).length;
    console.log('  pk', contohPk.pk_id, 'paged total:', fPk.body.total, 'unpaged rows:', nAll);
    cek('filter PK: total paged = jumlah baris tanpa paging', fPk.ok && fPk.body.total === nAll && nAll > 0, JSON.stringify({ t: fPk.body.total, n: nAll }));
    cek('filter PK: semua baris ber-PK itu', (allPk.body.rows || allPk.body || []).every(r => String(r.pk_id) === String(contohPk.pk_id)), '');
  } else {
    // DB terintegrasi: tidak ada satu pun klien ber-pk_id (semua impor
    // NULL + seed tidak jalan) — filter PK yang tidak ada harus 0 baris.
    const fNone = await req('GET', '/api/klien?pk=999999&limit=1');
    cek('filter PK: pk yang tidak ada -> total 0 (DB ini tanpa klien ber-PK)', fNone.ok && fNone.body.total === 0, JSON.stringify(fNone.body.total));
  }
  const fKat = await req('GET', '/api/klien?kategori=Anak&limit=3');
  cek('filter kategori=Anak: semua baris kategori Anak + strip cocok', fKat.ok && (fKat.body.rows || []).every(r => r.kategori === 'Anak') && fKat.body.perKategori && fKat.body.perKategori.Anak === fKat.body.total && fKat.body.perKategori.Dewasa === 0, JSON.stringify({ t: fKat.body.total, pk: fKat.body.perKategori }));

  console.log('== 09:16 — filter Litmas: kategori + kecamatan + jenis + klien_kategori ==');
  const l5 = await req('GET', '/api/litmas?limit=5&tahun=semua');
  const r5 = (l5.body.rows || []);
  cek('baris Litmas membawa klien_kategori', r5.length > 0 && r5.every(r => r.klien_kategori === 'Dewasa' || r.klien_kategori === 'Anak'), JSON.stringify(r5.slice(0, 2).map(r => r.klien_kategori)));
  cek('strip litmas: Dewasa+Anak perKategori = total (tahun=semua)', l5.body.perKategori && (l5.body.perKategori.Dewasa + l5.body.perKategori.Anak) === l5.body.total, JSON.stringify(l5.body.perKategori));
  const lAnak = await req('GET', '/api/litmas?kategori=Anak&limit=3&tahun=semua');
  cek('filter litmas kategori=Anak: semua baris Anak + strip cocok', lAnak.ok && (lAnak.body.rows || []).every(r => r.klien_kategori === 'Anak') && lAnak.body.perKategori && lAnak.body.perKategori.Anak === lAnak.body.total && lAnak.body.perKategori.Dewasa === 0, JSON.stringify({ t: lAnak.body.total, pk: lAnak.body.perKategori }));
  const jlRow = r5.find(r => r.jenis_litmas);
  if (jlRow) {
    const lJl = await req('GET', `/api/litmas?jenis_litmas=${encodeURIComponent(jlRow.jenis_litmas)}&limit=3&tahun=semua`);
    cek(`filter litmas jenis_litmas=${jlRow.jenis_litmas}: semua baris jenis itu`, lJl.ok && (lJl.body.rows || []).length > 0 && (lJl.body.rows || []).every(r => r.jenis_litmas === jlRow.jenis_litmas), JSON.stringify({ t: lJl.body.total }));
  } else { cek('ada baris Litmas ber-jenis untuk uji filter', false, ''); }
  const lKecRow = r5.find(r => r.klien_id);
  if (lKecRow) {
    const kd = await req('GET', '/api/klien/' + lKecRow.klien_id);
    const kecId = kd.body && kd.body.kecamatan_id;
    if (kecId) {
      const lKec = await req('GET', `/api/litmas?kecamatan=${kecId}&limit=1&tahun=semua`);
      const allKec = await req('GET', `/api/litmas?kecamatan=${kecId}&tahun=semua`);
      const nAll = (allKec.body.rows || allKec.body || []).length;
      console.log('  litmas kecamatan', kecId, 'paged total:', lKec.body.total, 'unpaged rows:', nAll);
      cek('filter litmas kecamatan: total paged = jumlah baris tanpa paging', lKec.ok && lKec.body.total === nAll && nAll > 0, JSON.stringify({ t: lKec.body.total, n: nAll }));
    } else { cek('klien contoh Litmas punya kecamatan_id', false, 'kecamatan kosong'); }
  }

  console.log('== 09:16 — perKategori per peran (PK fayhsa, scope caseload) ==');
  const jar2 = {};
  async function req2(method, path, body) {
    const h = { 'Content-Type': 'application/json' };
    if (jar2.cookie) h.Cookie = jar2.cookie;
    const r = await fetch(BASE + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie');
    if (sc) jar2.cookie = sc.split(';')[0];
    return { status: r.status, ok: r.ok, body: await r.json().catch(() => ({})) };
  }
  const lp = await req2('POST', '/api/login', { username: 'fayhsa', password: 'fayhsa123' });
  if (lp.ok) {
    const dp = await req2('GET', '/api/dashboard');
    const p = dp.body.perKategori;
    console.log('  fayhsa dashboard:', JSON.stringify({ total: dp.body.totalKlien, aktif: dp.body.klienAktif, pk: p }));
    cek('PK: Dewasa+Anak total = totalKlien (scope)', !!p && (p.Dewasa.total + p.Anak.total) === dp.body.totalKlien, JSON.stringify(p));
    cek('PK: Dewasa+Anak aktif = klienAktif (scope)', !!p && (p.Dewasa.aktif + p.Anak.aktif) === dp.body.klienAktif, JSON.stringify(p));
  } else { cek('login fayhsa (PK) untuk uji scope', false, JSON.stringify(lp.body)); }

  console.log('== 09:08 — nomor registrasi lama + lencana CONTOH ==');
  const aq = await req('GET', '/api/klien/109683');
  console.log('  Aqilah:', JSON.stringify({ nama: aq.body.nama, no_registrasi: aq.body.no_registrasi, no_register_lama: aq.body.no_register_lama, is_contoh: aq.body.is_contoh }));
  cek('Aqilah (id 109683): no_register_lama kosong, no_registrasi REG-2026-22915210808', aq.ok && aq.body.no_registrasi === 'REG-2026-22915210808' && !aq.body.no_register_lama, JSON.stringify(aq.body));
  cek('Aqilah: is_contoh TEXT 0 (bukan contoh) — lencana harus hilang di UI', aq.ok && (aq.body.is_contoh === '0' || aq.body.is_contoh === 0), JSON.stringify(aq.body.is_contoh));
  let adaLama = null;
  for (const pg of [1, 20, 100]) {
    const kLama = await req('GET', `/api/klien?limit=50&page=${pg}`);
    adaLama = (kLama.body.rows || []).find(r => r.no_register_lama);
    if (adaLama) break;
  }
  cek('ada klien dengan no_register_lama (helper memakai nomor lama)', !!adaLama, JSON.stringify(adaLama && { id: adaLama.id, lama: adaLama.no_register_lama, baru: adaLama.no_registrasi }));

  console.log('== 09:11/09:12/09:13 — teks tampil yang disajikan server ==');
  const idx = await req('GET', '/', null, true);
  cek('index.html memuat footer pendek persis', idx.ok && idx.text.includes('MONALISA') && idx.text.includes('Bapas Kelas I Jakarta Barat'), '');
  cek('index.html: TIDAK ada teks footer panjang (SQLite / UU 22/2022 di footer)', idx.ok && !idx.text.includes('Data klien tersimpan lokal'), '');
  cek('index.html: TIDAK ada value="admin123" di input password', idx.ok && !idx.text.includes('value="admin123"'), '');
  cek('index.html: TIDAK ada kredensial seed tampil (admin/admin123, fayhsa/fayhsa123)', idx.ok && !idx.text.includes('admin/admin123') && !idx.text.includes('fayhsa/fayhsa123'), '');
  cek('index.html: dropdown user ada (userDropdown + Profil + Logout)', idx.ok && idx.text.includes('userDropdown') && idx.text.includes('Profil') && idx.text.includes('Logout'), '');
  const appJs = await req('GET', '/app.js', null, true);
  cek('app.js disajikan', appJs.ok && appJs.text.length > 100000, String(appJs.text.length));
  cek('app.js: helper noRegTampil + isContoh + kategoriBadge ada', appJs.ok && appJs.text.includes('function noRegTampil') && appJs.text.includes('function isContoh') && appJs.text.includes('function kategoriBadge'), '');
  cek('app.js: kartu Dewasa vs Anak di Beranda ada', appJs.ok && appJs.text.includes('Dewasa vs Anak'), '');
  cek('app.js: TIDAK ada teks "Library peta (Leaflet)" / "Ubin latar dari OpenStreetMap"', appJs.ok && !appJs.text.includes('Library peta (Leaflet)') && !appJs.text.includes('Ubin latar dari OpenStreetMap'), '');
  cek('app.js: TIDAK ada "SQLite" di teks tampil', appJs.ok && !appJs.text.includes('SQLite'), '');
  cek('app.js: TIDAK ada "(GeoJSON) gagal dimuat dari file lokal"', appJs.ok && !appJs.text.includes('GeoJSON) gagal dimuat dari file lokal'), '');
  cek('app.js: TIDAK ada pesan error mentah "Peta gagal diinisialisasi ("', appJs.ok && !appJs.text.includes('Peta gagal diinisialisasi ('), '');
  cek('app.js: gerbang bisaBuatLitmas + pesan Hanya Registrasi ada', appJs.ok && appJs.text.includes('bisaBuatLitmas') && appJs.text.includes('Hanya Registrasi yang bisa menambah Litmas'), '');
  cek('app.js: filter kecamatan + PK (klien) dan jenis Litmas ada', appJs.ok && appJs.text.includes("klienFilterChange('kecamatan'") && appJs.text.includes("klienFilterChange('pk'") && appJs.text.includes('LITMAS.jenis_litmas'), '');

  console.log(`\nHASIL: ${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('ERROR:', e); process.exit(1); });
