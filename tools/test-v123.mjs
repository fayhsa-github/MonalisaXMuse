// Uji v1.23 — F4 (akses lewat Litmas), dayjs, Fuse, PapaParse.
// Jalankan: node tools/test-v123.mjs   (server harus sudah jalan di BASE)
// Env: BASE (default http://localhost:3101), DB (fresh|snapshot|terintegrasi),
//   UJI_PASS (password akun uji di DB terintegrasi; default 'uji12345').
// Keluar 0 bila semua cek lulus, 1 bila ada yang gagal.
// CATATAN: DB fresh/snapshot memakai akun seed (admin/admin123,
// fayhsa/fayhsa123 = PK BKD, pk_anak/pk123 = PK BKA). DB terintegrasi
// memakai akun asli yang password-nya di-set di SALINAN uji saja.
const BASE = process.env.BASE || 'http://localhost:3101';
const DB = process.env.DB || 'fresh';
const UJI_PASS = process.env.UJI_PASS || 'uji12345';
let lulus = 0, gagal = 0;
function cek(nama, kond, info = '') {
  if (kond) { lulus++; console.log(`  PASS ${nama}`); }
  else { gagal++; console.log(`  FAIL ${nama} ${info}`); }
}
class Klien {
  constructor() { this.cookie = ''; }
  async login(username, password) {
    const r = await fetch(BASE + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('login gagal ' + username + ': ' + (t.error || r.status));
    this.cookie = (r.headers.get('set-cookie') || '').split(';')[0];
    this.user = t.user;
    return t.user;
  }
  async req(method, path, body, form) {
    const h = { Cookie: this.cookie };
    let b;
    if (form) { b = form; }
    else if (body !== undefined) { h['Content-Type'] = 'application/json'; b = JSON.stringify(body); }
    const r = await fetch(BASE + path, { method, headers: h, body: b });
    const t = await r.json().catch(() => ({}));
    return { status: r.status, ok: r.ok, body: t };
  }
  get(p) { return this.req('GET', p); }
  post(p, b) { return this.req('POST', p, b); }
  put(p, b) { return this.req('PUT', p, b); }
  async postCSV(path, csvText, filename) {
    const fd = new FormData();
    fd.append('file', new Blob([csvText], { type: 'text/csv' }), filename);
    return this.req('POST', path, undefined, fd);
  }
}
const admin = new Klien();
const fayhsa = new Klien(); // PK BKD (seed) — di terintegrasi: ADMIN_TU
const pkAnak = new Klien(); // PK BKA (seed)

async function main() {
  console.log(`== v1.23 — DB=${DB} BASE=${BASE} ==`);
  if (DB === 'terintegrasi') {
    await admin.login('fayhsa', UJI_PASS);
    await fayhsa.login('tiurma.herliwaty', UJI_PASS); // PK id 71
    await pkAnak.login('amalia.lathifah', UJI_PASS); // PK id 26 (kontrol: bukan caseload/bukan Litmas)
  } else {
    await admin.login('admin', 'admin123');
    await fayhsa.login('fayhsa', 'fayhsa123');
    await pkAnak.login('pk_anak', 'pk123');
  }
  const d0 = await admin.get('/api/dashboard');
  cek('dashboard 200', d0.ok, JSON.stringify(d0.body).slice(0, 120));
  const baseTotal = d0.ok ? d0.body.totalKlien : -1;
  console.log(`  (baseline totalKlien=${baseTotal} aktif=${d0.body.klienAktif} berakhir=${d0.body.klienBerakhir} litmasJalan=${d0.body.litmasJalan})`);

  console.log('== 0. Vendor + endpoint saran ==');
  for (const f of ['vendor/dayjs.min.js', 'vendor/fuse.min.mjs', 'vendor/papaparse.min.js', 'vendor/chart.umd.min.js']) {
    const r = await fetch(BASE + '/' + f);
    cek(`GET /${f} 200`, r.status === 200, 'status ' + r.status);
  }
  const idx = await fetch(BASE + '/');
  const idxT = await idx.text();
  cek('index.html memuat dayjs + fuse + papaparse', idxT.includes('vendor/dayjs.min.js') && idxT.includes('vendor/fuse.min.mjs') && idxT.includes('vendor/papaparse.min.js'));
  const pendek = await admin.get('/api/klien/saran-nama?q=ab');
  cek('saran-nama q<3 huruf -> saran kosong', pendek.ok && Array.isArray(pendek.body.saran) && pendek.body.saran.length === 0, JSON.stringify(pendek.body));

  if (DB === 'fresh') {
    console.log('== 1. F4 (fresh): Litmas menunjuk PK, klien tanpa caseload ==');
    const ck = await admin.post('/api/klien', { nama: 'UJI V123 F4', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1990-01-01' });
    cek('POST /api/klien 200', ck.ok, JSON.stringify(ck.body));
    const K = ck.body.id;
    const cl = await admin.post('/api/litmas', { klien_id: K, jenis_litmas: 'PB', no_permintaan: 'LIT-UJI123-001', pemohon: 'Rutan Contoh', tgl_permintaan: '2026-12-21', tgl_diterima: '2026-12-21', pk_id: fayhsa.user.id });
    cek('POST /api/litmas (pk_id=fayhsa) 200', cl.ok, JSON.stringify(cl.body));
    const L = cl.body.id;
    const buka = await fayhsa.get('/api/klien/' + K);
    cek('F4: PK ditunjuk di Litmas BOLEH buka detail klien (200)', buka.ok && buka.body.id === K, JSON.stringify(buka.body).slice(0, 160));
    const ked = await fayhsa.get('/api/klien/' + K + '/kedudukan');
    cek('F4: PK ditunjuk di Litmas BOLEH buka kedudukan (200)', ked.ok, 'status ' + ked.status);
    const lit = await fayhsa.get('/api/litmas/' + L);
    cek('F4: PK ditunjuk BOLEH buka detail Litmas (200)', lit.ok && lit.body.id === L, 'status ' + lit.status);
    const tolak = await pkAnak.get('/api/klien/' + K);
    cek('F4: PK lain (bukan Litmas, bukan caseload) tetap 403', tolak.status === 403, 'status ' + tolak.status);
    const tolakLit = await pkAnak.get('/api/litmas/' + L);
    cek('F4: PK lain tetap 403 di detail Litmas', tolakLit.status === 403, 'status ' + tolakLit.status);
    const daftar = await fayhsa.get('/api/klien?limit=100');
    const rows = Array.isArray(daftar.body) ? daftar.body : (daftar.body.rows || []);
    cek('Keputusan daftar: klien Litmas-saja TIDAK masuk Daftar Klien PK (caseload saja)', !rows.some(k => k.id === K), 'ditemukan di daftar: ' + rows.some(k => k.id === K));
    const saran = await fayhsa.get('/api/klien/saran-nama?q=UJI%20V123%20F4');
    cek('F4: saran-nama PK menemukan klien Litmas-saja (lewat_litmas=1)', saran.ok && (saran.body.saran || []).some(s => s.id === K && s.lewat_litmas === 1), JSON.stringify(saran.body));
    const st = await fayhsa.put('/api/klien/' + K + '/status', { status: 'Litmas' });
    cek('F4 (warisan getKlienFor): PUT status oleh PK Litmas lolos gerbang akses (200) — dicatat, bukan diubah perilakunya', st.ok, 'status ' + st.status + ' ' + JSON.stringify(st.body));

    console.log('== 2. dayjs: deadline batas (lewati Sabtu-Minggu saja) ==');
    const dlCases = [
      // [jenis, kategori, tgl_diterima, harapan] — Natal 25 Des 2026 (Jum) DIHITUNG hari kerja (tanpa libur nasional, v1.16 belum disetujui)
      ['PB', 'Dewasa', '2026-12-21', '2026-12-30'], // Sen + 7 hk (22,23,24,25,28,29,30)
      ['DIVERSI', 'Anak', '2026-12-21', '2026-12-24'], // Sen + 3 hk (22,23,24)
      ['PB', 'Dewasa', '2026-12-18', '2026-12-29'], // Jum + 7 hk (21,22,23,24,25,28,29)
      ['DIVERSI', 'Anak', '2026-12-18', '2026-12-23'], // Jum + 3 hk (21,22,23)
    ];
    for (const [jenis, kat, tgl, harap] of dlCases) {
      const ck2 = await admin.post('/api/klien', { nama: `UJI V123 DL ${jenis} ${tgl}`, kategori: kat, jenis_program: jenis === 'DIVERSI' ? 'DIVERSI' : 'PB', tgl_lahir: kat === 'Anak' ? '2012-01-01' : '1990-01-01' });
      const K2 = ck2.body.id;
      const cl2 = await admin.post('/api/litmas', { klien_id: K2, jenis_litmas: jenis, no_permintaan: `LIT-UJI123-${jenis}-${tgl}`, pemohon: 'PN Contoh', tgl_permintaan: tgl, tgl_diterima: tgl, pk_id: fayhsa.user.id });
      cek(`deadline ${jenis}/${kat} dari ${tgl} = ${harap}`, cl2.ok && cl2.body.deadline === harap, JSON.stringify(cl2.body));
    }

    console.log('== 3. Fuse: typo dua arah ==');
    const ca = await admin.post('/api/klien', { nama: 'Abdullah Lutfi Alatas', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1985-05-05' });
    const cb = await admin.post('/api/klien', { nama: 'Abdullah Luthfi', kategori: 'Dewasa', jenis_program: 'PB', tgl_lahir: '1988-08-08' });
    cek('dua klien Abdullah dibuat', ca.ok && cb.ok, JSON.stringify({ a: ca.body, b: cb.body }));
    const s1 = await admin.get('/api/klien/saran-nama?q=' + encodeURIComponent('Abdullah Luthfi'));
    cek('cari "Abdullah Luthfi" menemukan "Abdullah Lutfi Alatas"', s1.ok && (s1.body.saran || []).some(s => s.nama === 'Abdullah Lutfi Alatas'), JSON.stringify(s1.body));
    const s2 = await admin.get('/api/klien/saran-nama?q=' + encodeURIComponent('Abdullah Lutfi Alatas'));
    cek('cari "Abdullah Lutfi Alatas" menemukan "Abdullah Luthfi"', s2.ok && (s2.body.saran || []).some(s => s.nama === 'Abdullah Luthfi'), JSON.stringify(s2.body));
    const s3 = await admin.get('/api/klien?q=' + encodeURIComponent('Abdullah Luthfi'));
    const r3 = Array.isArray(s3.body) ? s3.body : (s3.body.rows || []);
    cek('pencarian eksak LIKE tetap jalan (menemukan Abdullah Luthfi)', s3.ok && r3.some(k => k.nama === 'Abdullah Luthfi'), 'jumlah ' + r3.length);

    console.log('== 4. PapaParse: CSV multi-baris (3 situs impor) ==');
    const csvKlien = 'nama,nik,kategori,jenis_kelamin,tgl_lahir,provinsi,kota,kecamatan,kelurahan,alamat,no_hp,penjamin_nama,penjamin_hubungan,penjamin_hp,tindak_pidana,jenis_program,masa_pengawasan_bulan,total_jam_kerja_sosial,asal,tgl_mulai,tgl_akhir,pk,asesmen_risiko,status,no_registrasi,tempat_lahir,kewarganegaraan,agama,pekerjaan,pendidikan_terakhir,lama_pidana,instansi_penahan,perkara_lain,residivis,riwayat_medis,no_laporan_polisi,no_putusan,tgl_putusan,hasil_putusan,tahap,pasal,no_register_lama,no_register_litmas_lama,no_sk,tgl_sk,vonis,no_eksekusi,tgl_eksekusi,tahap_bimbingan,penjamin_tempat_lahir,penjamin_tgl_lahir,penjamin_alamat,penjamin_no_ktp,penjamin_no_kk,tgl_terima,tgl_daftar,kategori_tindak_pidana,uu,legacy_json\r\n'
      + 'UJI123 SATU,,Dewasa,L,1990-01-01,DKI Jakarta,Jakarta Barat,Palmerah,Palmerah,"Jl. Mawar No. 5",081200000101,Siti,Ibu,081200000102,Pencurian,PB,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,\r\n'
      + 'UJI123 DUA,,Dewasa,L,1991-02-02,DKI Jakarta,Jakarta Barat,Palmerah,Palmerah,"Jl. Melati No. 7\nRT 01/RW 02, Palmerah",081200000201,Siti,Ibu,081200000202,Pencurian,PB,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,\r\n'
      + 'UJI123 TIGA,,Anak,L,2012-03-03,DKI Jakarta,Jakarta Barat,Palmerah,Palmerah,"Jl. Kenanga No. 9\nBlok B, Lantai 2",081200000301,Siti,Ibu,081200000302,Pencurian,DIVERSI,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,\r\n';
    const impK = await admin.postCSV('/api/import/klien', csvKlien, 'uji-klien.csv');
    cek('impor klien multi-baris: imported=3 skipped=0', impK.ok && impK.body.imported === 3 && impK.body.skipped === 0, JSON.stringify(impK.body).slice(0, 300));
    const cekDua = await admin.get('/api/klien?q=' + encodeURIComponent('UJI123 DUA'));
    const rDua = Array.isArray(cekDua.body) ? cekDua.body : (cekDua.body.rows || []);
    cek('alamat multi-baris tersimpan utuh (mengandung baris baru)', rDua.length === 1 && typeof rDua[0].alamat === 'string' && rDua[0].alamat.includes('\n') && rDua[0].alamat.includes('RT 01/RW 02'), JSON.stringify(rDua[0] && rDua[0].alamat));
    const csvLitmas = 'no_permintaan,klien_nama,klien_kategori,klien_tgl_lahir,klien_tempat_lahir,klien_jenis_kelamin,klien_alamat,klien_kelurahan,klien_kecamatan,klien_no_hp,klien_agama,klien_pekerjaan,klien_pendidikan,jenis_litmas,tgl_diterima,tgl_permintaan,pemohon,bapas_asal,bapas_tujuan,no_surat_pelimpahan,tgl_surat_pelimpahan,pasal,uu,tindak_pidana,vonis,upt_asal,no_putusan,tgl_putusan,no_eksekusi,tgl_eksekusi,pk,status,tahun,penjamin_nama,penjamin_hubungan,penjamin_tempat_lahir,penjamin_tgl_lahir,penjamin_alamat,penjamin_no_telp,no_register_lapas_rutan,legacy_json\r\n'
      + 'LIT-UJI123-IMP1,UJI123 SATU,Dewasa,1990-01-01,Jakarta,L,"Jl. Mawar No. 5",Palmerah,Palmerah,081200000101,Islam,Buruh,SMA,PB,2026-12-21,2026-12-21,Rutan Contoh,,,,,362,KUHP,Pencurian,5 Tahun,Rutan Contoh,,,,,,fayhsa,Masuk,2026,Siti,Ibu,Jakarta,1965-05-05,"Jl. Mawar No. 5\nRT 01/RW 02",081200000102,,\r\n'
      + 'LIT-UJI123-IMP2,UJI123 DUA,Dewasa,1991-02-02,Jakarta,L,"Jl. Melati No. 7",Palmerah,Palmerah,081200000201,Islam,Buruh,SMA,PB,2026-12-21,2026-12-21,Rutan Contoh,,,,,362,KUHP,Pencurian,5 Tahun,Rutan Contoh,,,,,,fayhsa,Masuk,2026,Siti,Ibu,Jakarta,1965-05-05,"Jl. Melati No. 7",081200000202,,\r\n';
    const impL = await admin.postCSV('/api/import/litmas', csvLitmas, 'uji-litmas.csv');
    cek('impor Litmas multi-baris: imported=2 skipped=0', impL.ok && impL.body.imported === 2 && impL.body.skipped === 0, JSON.stringify(impL.body).slice(0, 300));
    const csvSidang = 'tgl_sidang,tpp_ke,tahun,no_sidang,no_register_litmas,jenis_usulan,is_limpah,klien_nama,klien_kategori,klien_tgl_lahir,klien_tempat_lahir,klien_jenis_kelamin,klien_alamat,klien_kelurahan,klien_kecamatan,klien_no_hp,klien_agama,klien_pekerjaan,klien_pendidikan,pidana,lama_pidana,rri_kategori,ispn_nilai,faktor_kriminogenik,latar_belakang,kelengkapan,residivis,rekomendasi,deskripsi_usulan,draft_litmas_url,anev_pk,pencatat_email,asal_permohonan,kategori_tindak_pidana,pk,penjamin_nama,penjamin_hubungan,penjamin_tempat_lahir,penjamin_tgl_lahir,penjamin_alamat,penjamin_no_telp,legacy_json\r\n'
      + '2026-12-21,1,2026,TPP-UJI123-1,LIT-UJI123-IMP1,PB,0,UJI123 SATU,Dewasa,1990-01-01,Jakarta,L,"Jl. Mawar No. 5",Palmerah,Palmerah,081200000101,Islam,Buruh,SMA,5 Tahun,5 Tahun,Rendah,Minimum,,"Latar belakang baris satu\nbaris dua — tetap satu baris sidang",Lengkap,0,Disetujui,Disetujui memenuhi syarat PB,,Anev Contoh,pencatat@contoh.id,Rutan Contoh,"Ketertiban / Harta Benda (pencurian, pemerasan, pengancaman, pembakaran)",fayhsa,Siti,Ibu,Jakarta,1965-05-05,"Jl. Mawar No. 5",081200000102,\r\n';
    const impS = await admin.postCSV('/api/import/sidang-tpp', csvSidang, 'uji-sidang.csv');
    cek('impor Sidang TPP multi-baris: imported=1 skipped=0', impS.ok && impS.body.imported === 1 && impS.body.skipped === 0, JSON.stringify(impS.body).slice(0, 300));
  }

  if (DB === 'snapshot') {
    console.log('== 1. Snapshot: Fuse nama asli + kontrol negatif F4 ==');
    const s1 = await admin.get('/api/klien/saran-nama?q=' + encodeURIComponent('Abdullah Luthfi'));
    cek('cari "Abdullah Luthfi" menemukan "Abdullah Lutfi Alatas" (data asli)', s1.ok && (s1.body.saran || []).some(s => s.nama === 'Abdullah Lutfi Alatas'), JSON.stringify(s1.body));
    const s2 = await admin.get('/api/klien/saran-nama?q=' + encodeURIComponent('Abdullah Lutfi Alatas'));
    cek('cari "Abdullah Lutfi Alatas" menemukan varian ejaan lain', s2.ok && (s2.body.saran || []).length >= 1, JSON.stringify(s2.body));
    // Kontrol negatif F4: di snapshot semua litmas.pk_id NULL + klien.pk_id
    // NULL — PK seed tidak ditunjuk di mana pun, jadi semua detail 403.
    const satu = await admin.get('/api/klien?limit=1');
    const rows1 = Array.isArray(satu.body) ? satu.body : (satu.body.rows || []);
    const K0 = rows1[0] && rows1[0].id;
    const tolak = await fayhsa.get('/api/klien/' + K0);
    cek('kontrol negatif: PK tanpa penunjukan tetap 403 di snapshot', tolak.status === 403, 'status ' + tolak.status + ' klien ' + K0);
    const d1 = await admin.get('/api/dashboard');
    cek('0 baris hilang (totalKlien tetap setelah uji baca)', d1.ok && d1.body.totalKlien === baseTotal, `sebelum ${baseTotal} sesudah ${d1.body.totalKlien}`);
  }

  if (DB === 'terintegrasi') {
    console.log('== 1. F4 (terintegrasi): kasus nyata Hendra Afrianto (klien 105577) ==');
    // Litmas 100012: klien 105577, pk_id 71 (Tiurma); klien.pk_id 21 (Haposan).
    const K = 105577, L = 100012;
    const buka = await fayhsa.get('/api/klien/' + K); // fayhsa = Tiurma di mode ini
    cek('F4: Tiurma (pk Litmas 71) BOLEH buka detail Hendra (200)', buka.ok && buka.body.id === K, 'status ' + buka.status);
    const ked = await fayhsa.get('/api/klien/' + K + '/kedudukan');
    cek('F4: Tiurma BOLEH buka kedudukan Hendra (200)', ked.ok, 'status ' + ked.status);
    const lit = await fayhsa.get('/api/litmas/' + L);
    cek('F4: Tiurma BOLEH buka detail Litmas 100012 (200)', lit.ok && lit.body.id === L, 'status ' + lit.status);
    const tolak = await pkAnak.get('/api/klien/' + K); // pkAnak = Amalia (26)
    cek('F4: Amalia (bukan Litmas, bukan caseload) tetap 403', tolak.status === 403, 'status ' + tolak.status);
    const tolakLit = await pkAnak.get('/api/litmas/' + L);
    cek('F4: Amalia tetap 403 di detail Litmas 100012', tolakLit.status === 403, 'status ' + tolakLit.status);
    const haposan = new Klien();
    await haposan.login('haposan.pohan', UJI_PASS);
    const kaseload = await haposan.get('/api/klien/' + K);
    cek('kontrol: Haposan (caseload pk 21) tetap BOLEH buka (200)', kaseload.ok, 'status ' + kaseload.status);
    const daftar = await fayhsa.get('/api/klien?limit=100');
    const rows = Array.isArray(daftar.body) ? daftar.body : (daftar.body.rows || []);
    cek('Keputusan daftar: Hendra TIDAK masuk Daftar Klien Tiurma (caseload saja)', !rows.some(k => k.id === K), 'ditemukan: ' + rows.some(k => k.id === K));
    const saran = await fayhsa.get('/api/klien/saran-nama?q=' + encodeURIComponent('Hendra Afrianto'));
    cek('F4: saran-nama Tiurma menemukan Hendra (lewat_litmas=1)', saran.ok && (saran.body.saran || []).some(s => s.id === K && s.lewat_litmas === 1), JSON.stringify(saran.body));
    const negatif = await fayhsa.get('/api/klien/105594'); // Farida: litmas pk 62, klien pk 26
    cek('F4 negatif: Tiurma 403 pada klien tanpa kaitan (105594 Farida)', negatif.status === 403, 'status ' + negatif.status);
    const sA = await admin.get('/api/klien/saran-nama?q=' + encodeURIComponent('Abdullah Luthfi'));
    cek('Fuse (admin): "Abdullah Luthfi" menemukan "Abdullah Lutfi Alatas"', sA.ok && (sA.body.saran || []).some(s => s.nama === 'Abdullah Lutfi Alatas'), JSON.stringify(sA.body));
    const d1 = await admin.get('/api/dashboard');
    cek('0 baris hilang (totalKlien tetap setelah uji baca)', d1.ok && d1.body.totalKlien === baseTotal, `sebelum ${baseTotal} sesudah ${d1.body.totalKlien}`);
  }

  console.log(`\n== HASIL DB=${DB}: ${lulus} lulus, ${gagal} gagal ==`);
  process.exit(gagal ? 1 : 0);
}
main().catch(e => { console.error('ERROR', e); process.exit(1); });
