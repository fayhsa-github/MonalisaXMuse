// v4.70 — Referensi perkara KUHP 2023 (UU No. 1 Tahun
// 2023) ditambah ayat + huruf + deskripsi (Fayhsa 30 Des
// 2026 12:10 WIB): di Assign Layanan registrasi, pasal
// bisa dipilih/dicari sampai ayat/hurufnya dan deskripsi
// perbuatannya tampil. Satu sumber rincian ayat/huruf
// pasal-pasal KUHP 2023 yang lazim jadi perkara klien
// Bapas; baris pasal dasar existing tetap ada (data lama
// tertaut tidak dipindah), rincian lahir sebagai baris
// referensi tambahan ber-ayat/huruf dengan kategori/
// perkara mengikuti baris dasarnya. Deskripsi adalah
// ringkasan perbuatan ayat/huruf itu (parafrase bunyi
// pasal UU 1/2023), bukan pengganti dakwaan/putusan —
// pasal sesuai surat usulan/dakwaan tetap yang dicatat.
// Admin TU bisa menambah/mengubah baris ayat/huruf/
// deskripsi lain lewat menu Data Referensi.
'use strict';

// [pasal, ayat, huruf, deskripsi]
const RINCIAN_KUHP2023_V470 = [
  // Kekerasan bersama di muka umum (pengeroyokan)
  ['262', '1', null, 'Kekerasan terhadap orang/barang terang-terangan di muka umum dengan tenaga bersama'],
  ['262', '2', null, 'Kekerasan bersama mengakibatkan hancurnya barang atau luka'],
  ['262', '3', null, 'Kekerasan bersama mengakibatkan luka berat'],
  ['262', '4', null, 'Kekerasan bersama mengakibatkan matinya orang'],
  // Penyesatan proses peradilan
  ['278', '1', 'a', 'Memalsukan, membuat, atau mengajukan bukti palsu untuk proses peradilan'],
  ['278', '1', 'b', 'Mengarahkan saksi memberi keterangan palsu di sidang pengadilan'],
  ['278', '1', 'c', 'Mengubah, merusak, menyembunyikan, menghilangkan, atau menghancurkan alat bukti'],
  ['278', '1', 'd', 'Mengubah/merusak/menyembunyikan/menghilangkan barang, alat, sarana, atau hasil tindak pidana yang jadi bukti'],
  ['278', '1', 'e', 'Menampilkan diri seolah pelaku tindak pidana sehingga menjalani proses peradilan'],
  ['278', '2', 'a', 'Penyesatan proses peradilan dilakukan dalam proses peradilan'],
  ['278', '2', 'b', 'Penyesatan proses peradilan dilakukan aparat penegak hukum/petugas pengadilan'],
  // Pemalsuan surat
  ['391', '1', null, 'Membuat palsu/memalsu surat yang dapat menimbulkan hak, perikatan, pembebasan utang, atau jadi bukti, untuk dipakai seolah asli'],
  ['391', '2', null, 'Memakai surat palsu/dipalsu seolah asli dan pemakaiannya dapat menimbulkan kerugian'],
  ['392', '1', null, 'Memalsu akta autentik/surat berharga'],
  ['394', null, null, 'Memasukkan keterangan palsu ke akta autentik'],
  // Perbuatan cabul
  ['414', '1', 'a', 'Perbuatan cabul di depan umum'],
  ['414', '1', 'b', 'Perbuatan cabul secara paksa dengan kekerasan/ancaman kekerasan'],
  ['414', '1', 'c', 'Perbuatan cabul dipublikasikan sebagai muatan pornografi'],
  ['414', '2', null, 'Memaksa orang lain dengan kekerasan/ancaman melakukan perbuatan cabul terhadap dirinya'],
  ['415', null, 'a', 'Perbuatan cabul dengan orang pingsan/tidak berdaya'],
  ['415', null, 'b', 'Perbuatan cabul dengan anak'],
  ['416', '1', null, 'Perbuatan cabul Pasal 414/415 mengakibatkan luka berat'],
  ['416', '2', null, 'Perbuatan cabul Pasal 414/415 mengakibatkan matinya orang'],
  ['418', '1', null, 'Percabulan dengan anak kandung/tiri/angkat/di bawah pengawasan untuk diasuh/dididik'],
  ['418', '2', 'a', 'Pejabat melakukan percabulan dengan bawahan/orang dipercayakan untuk dijaga'],
  ['418', '2', 'b', 'Dokter/guru/pegawai/pengurus/petugas lembaga melakukan cabul dengan orang di lembaga itu'],
  ['419', '1', null, 'Menghubungkan/mudahkan orang lain berbuat cabul/bersetubuh dengan anak'],
  ['419', '2', null, 'Memudahkan cabul/persetubuhan anak kandung/tiri/angkat/di bawah pengawasan'],
  ['422', '1', null, 'Menggerakkan/membawa/menempatkan/menyerahkan anak untuk percabulan/pelacuran/kesusilaan lain'],
  ['422', '2', null, 'Menyerahkan anak dengan janji pekerjaan/janji lain untuk percabulan/pelacuran'],
  // Minuman memabukkan, perjudian
  ['424', '1', null, 'Menjual/memberi minuman/bahan memabukkan kepada orang mabuk'],
  ['424', '2', null, 'Menjual/memberi minuman/bahan memabukkan kepada anak'],
  ['424', '3', null, 'Memaksa dengan kekerasan/ancaman meminum/memakai bahan memabukkan'],
  ['426', '1', 'a', 'Tanpa izin menawarkan/memberi kesempatan main judi jadi mata pencaharian/turut perusahaan perjudian'],
  ['426', '1', 'b', 'Tanpa izin menawarkan/memberi kesempatan umum main judi/turut perusahaan perjudian'],
  ['426', '1', 'c', 'Tanpa izin menjadikan turut permainan judi sebagai mata pencaharian'],
  ['427', null, null, 'Menggunakan kesempatan main judi yang diadakan tanpa izin'],
  // Penelantaran, pencemaran
  ['428', '1', null, 'Menempatkan/membiarkan orang terlantar padahal wajib memberi nafkah/merawat/memelihara'],
  ['428', '2', null, 'Pejabat wajib merawat/memelihara menelantarkan orang'],
  ['428', '3', 'a', 'Penelantaran mengakibatkan luka berat'],
  ['428', '3', 'b', 'Penelantaran mengakibatkan mati'],
  ['433', '1', null, 'Pencemaran lisan menyerang kehormatan/nama baik dengan tuduhan agar diketahui umum'],
  ['433', '2', null, 'Pencemaran tertulis tulisan/gambar disiarkan/diperlihatkan/ditempel di tempat umum'],
  ['434', '1', null, 'Fitnah: diberi kesempatan membuktikan tuduhan, tidak dapat, bertentangan dengan diketahuinya'],
  ['436', null, null, 'Penghinaan ringan menyerang kehormatan/nama baik bukan pencemaran/fitnah'],
  // Kemerdekaan orang, pemaksaan, perdagangan orang
  ['446', '1', null, 'Merampas kemerdekaan orang/meneruskan perampasan kemerdekaan secara melawan hukum'],
  ['446', '2', null, 'Perampasan kemerdekaan mengakibatkan luka berat'],
  ['446', '3', null, 'Perampasan kemerdekaan mengakibatkan matinya orang'],
  ['446', '4', null, 'Memberi tempat perampasan kemerdekaan/meneruskan perampasan kemerdekaan'],
  ['448', '1', 'a', 'Memaksa orang melakukan/tidak melakukan/membiarkan sesuatu dengan kekerasan/ancaman kekerasan'],
  ['448', '1', 'b', 'Memaksa orang dengan ancaman pencemaran/pencemaran tertulis (delik aduan)'],
  ['449', '1', 'a', 'Mengancam kekerasan terang-terangan tenaga bersama terhadap orang/barang'],
  ['449', '1', 'b', 'Mengancam tindak pidana bahaya keamanan umum orang/barang'],
  ['449', '1', 'c', 'Mengancam perkosaan/perbuatan cabul'],
  ['449', '1', 'd', 'Mengancam tindak pidana terhadap nyawa'],
  ['449', '1', 'e', 'Mengancam penganiayaan berat'],
  ['449', '1', 'f', 'Mengancam akan melakukan pembakaran'],
  ['449', '2', null, 'Ancaman tertulis dengan syarat tertentu'],
  ['452', '1', null, 'Menarik anak dari kekuasaan/pengawasan yang berwenang'],
  ['452', '2', null, 'Menarik anak dengan tipu muslihat/kekerasan/ancaman atau anak belum 12 tahun'],
  ['454', '1', null, 'Melarikan anak di luar kemauan orang tua/wali dengan persetujuan anak'],
  ['454', '2', null, 'Melarikan perempuan dengan tipu muslihat/kekerasan/ancaman kekerasan'],
  ['455', '1', null, 'Perdagangan orang: rekrut/angkut/tampung/kirim/pindah/terima dengan cara melawan hukum untuk eksploitasi'],
  ['455', '2', null, 'Perdagangan orang mengakibatkan orang tereksploitasi'],
  // Nyawa, aborsi, tubuh
  ['458', '1', null, 'Pembunuhan merampas nyawa orang lain'],
  ['458', '2', null, 'Pembunuhan terhadap ibu/ayah/istri/suami/anak (pidana dapat ditambah 1/3)'],
  ['458', '3', null, 'Pembunuhan diikuti/disertai/didahului tindak pidana lain untuk persiapan/pelarian/penguasaan barang'],
  ['460', '1', null, 'Ibu merampas nyawa anak saat/tidak lama setelah dilahirkan karena takut diketahui'],
  ['460', '2', null, 'Pembunuhan anak sendiri dengan rencana terlebih dahulu'],
  ['463', '1', null, 'Perempuan melakukan aborsi'],
  ['464', '1', 'a', 'Melakukan aborsi terhadap perempuan dengan persetujuannya'],
  ['464', '1', 'b', 'Melakukan aborsi terhadap perempuan tanpa persetujuannya'],
  ['466', '1', null, 'Penganiayaan terhadap orang lain'],
  ['466', '2', null, 'Penganiayaan mengakibatkan luka berat'],
  ['466', '3', null, 'Penganiayaan mengakibatkan matinya orang'],
  ['467', '1', null, 'Penganiayaan dengan rencana lebih dahulu'],
  ['467', '2', null, 'Penganiayaan berencana mengakibatkan luka berat'],
  ['467', '3', null, 'Penganiayaan berencana mengakibatkan matinya orang'],
  ['468', '1', null, 'Penganiayaan berat melukai berat orang lain'],
  ['468', '2', null, 'Penganiayaan berat mengakibatkan mati'],
  ['469', '1', null, 'Penganiayaan berat dengan rencana lebih dahulu'],
  ['469', '2', null, 'Penganiayaan berat berencana mengakibatkan matinya orang'],
  ['470', null, 'a', 'Pemberatan penganiayaan terhadap pejabat menjalankan tugas sah'],
  ['470', null, 'b', 'Pemberatan penganiayaan dengan bahan berbahaya bagi nyawa/kesehatan'],
  ['470', null, 'c', 'Pemberatan penganiayaan terhadap ibu/ayah'],
  ['471', '1', null, 'Penganiayaan ringan tidak menimbulkan penyakit/halangan profesi/jabatan/mata pencaharian'],
  ['471', '2', null, 'Penganiayaan ringan terhadap orang bekerja padanya/bawahannya'],
  ['472', null, 'a', 'Penyerangan/perkelahian berkelompok mengakibatkan luka berat'],
  ['472', null, 'b', 'Penyerangan/perkelahian berkelompok mengakibatkan matinya orang'],
  // Perkosaan
  ['473', '1', null, 'Perkosaan memaksa bersetubuh dengan kekerasan/ancaman kekerasan'],
  ['473', '2', 'a', 'Persetubuhan karena percaya pelaku suami/istri sahnya (termasuk perkosaan)'],
  ['473', '2', 'b', 'Persetubuhan dengan anak (termasuk perkosaan)'],
  ['473', '2', 'c', 'Persetubuhan dengan orang pingsan/tidak berdaya (termasuk perkosaan)'],
  ['473', '2', 'd', 'Persetubuhan penyandang disabilitas mental/intelektual dengan imbalan/wibawa/penyesatan'],
  ['473', '3', 'a', 'Memasukkan alat kelamin ke anus/mulut orang lain (dianggap perkosaan)'],
  ['473', '3', 'b', 'Memasukkan alat kelamin orang lain ke anus/mulutnya sendiri (dianggap perkosaan)'],
  ['473', '3', 'c', 'Memasukkan bagian tubuh bukan alat kelamin/benda ke alat kelamin/anus orang lain'],
  ['473', '7', null, 'Perkosaan mengakibatkan luka berat'],
  ['473', '8', null, 'Perkosaan mengakibatkan matinya orang'],
  // Kealpaan mati/luka
  ['474', '1', null, 'Kealpaan menyebabkan orang lain luka timbul penyakit/halangan pekerjaan'],
  ['474', '2', null, 'Kealpaan menyebabkan luka berat'],
  ['474', '3', null, 'Kealpaan menyebabkan matinya orang'],
  // Pencurian
  ['477', '1', 'a', 'Pencurian benda suci keagamaan/kepercayaan'],
  ['477', '1', 'b', 'Pencurian benda purbakala/benda cagar budaya'],
  ['477', '1', 'c', 'Pencurian ternak/barang sumber mata pencaharian/nafkah utama'],
  ['477', '1', 'd', 'Pencurian saat kebakaran/ledakan/bencana/kapal karam/kecelakaan/huru-hara/pemberontakan/perang'],
  ['477', '1', 'e', 'Pencurian malam hari dalam rumah/pekarangan tertutup ada rumahnya tanpa diketahui/dikehendaki berhak'],
  ['477', '1', 'f', 'Pencurian merusak/membongkar/memotong/memecah/memanjat/kunci palsu/perintah palsu/pakaian jabatan palsu'],
  ['477', '1', 'g', 'Pencurian bersama-sama dan bersekutu'],
  ['477', '2', null, 'Pencurian malam rumah/pekarangan disertai cara huruf f dan/atau bersama bersekutu'],
  ['479', '1', null, 'Pencurian didahului/disertai/diikuti kekerasan/ancaman kekerasan'],
  ['479', '2', 'a', 'Pencurian kekerasan malam rumah/pekarangan, jalan umum, atau kendaraan angkutan umum berjalan'],
  ['479', '2', 'b', 'Pencurian kekerasan dengan merusak/membongkar/memanjat/kunci palsu/perintah palsu/pakaian jabatan palsu'],
  ['479', '2', 'c', 'Pencurian kekerasan mengakibatkan luka berat'],
  ['479', '2', 'd', 'Pencurian kekerasan bersama-sama dan bersekutu'],
  ['479', '3', null, 'Pencurian kekerasan mengakibatkan matinya orang'],
  ['479', '4', null, 'Pencurian kekerasan luka berat/mati bersama bersekutu disertai malam/cara masuk khusus'],
  // Pemerasan/pengancaman, penggelapan, penipuan
  ['482', '1', 'a', 'Pemerasan memaksa memberi barang dengan kekerasan/ancaman kekerasan'],
  ['482', '1', 'b', 'Pemerasan memaksa memberi utang/membuat pengakuan utang/menghapus piutang'],
  ['483', '1', 'a', 'Pengancaman ancaman pencemaran/rahasia memaksa memberi barang'],
  ['483', '1', 'b', 'Pengancaman memaksa memberi utang/membuat pengakuan utang/menghapus piutang (delik aduan)'],
  ['493', null, 'a', 'Penjual menipu pembeli menyerahkan barang lain dari ditentukan pembeli'],
  ['493', null, 'b', 'Penjual menipu pembeli tentang keadaan/sifat/banyaknya barang'],
  ['494', null, 'a', 'Penipuan ringan barang/utang/piutang nilai tidak lebih Rp1.000.000'],
  ['494', null, 'b', 'Penipuan ringan keuntungan penjual tidak lebih Rp1.000.000'],
  // Perusakan, penadahan
  ['521', '1', null, 'Merusak/menghancurkan/membuat tidak dapat dipakai/menghilangkan barang milik orang lain'],
  ['521', '2', null, 'Perusakan barang kerugian tidak lebih Rp500.000'],
  ['591', '1', 'a', 'Penadahan membeli/menyewa/menukar/menerima gadai/hadiah barang hasil tindak pidana'],
  ['591', '1', 'b', 'Penadahan menarik keuntungan hasil barang tindak pidana'],
  ['591', '2', null, 'Penadahan nilai barang tidak lebih Rp500.000'],
  ['592', null, null, 'Penadahan sebagai kebiasaan/mata pencaharian'],
  ['593', null, null, 'Penadahan ringan nilai barang kecil'],
  // Korupsi/suap (pengalihan Pasal 622)
  ['603', '1', null, 'Korupsi melawan hukum memperkaya diri/orang lain/korporasi merugikan keuangan/perekonomian negara'],
  ['604', null, null, 'Korupsi menyalahgunakan kewenangan/kesempatan/sarana jabatan merugikan keuangan/perekonomian negara'],
  ['605', '1', 'a', 'Memberi/menjanjikan sesuatu kepada pejabat/penyelenggara negara agar berbuat/tidak berbuat melawan kewajiban'],
  ['605', '1', 'b', 'Memberi/menjanjikan sesuatu kepada pejabat/penyelenggara negara karena berbuat/tidak berbuat melawan kewajiban'],
  ['606', '1', null, 'Pejabat/penyelenggara negara menerima hadiah/janji agar berbuat/tidak berbuat melawan kewajiban'],
  ['606', '2', null, 'Pejabat/penyelenggara negara menerima hadiah/janji karena kekuasaan/kewenangan jabatan'],
  // Narkotika pengalihan KUHP 2023
  ['609', '1', 'a', 'Memiliki/menyimpan/menguasai/menyediakan narkotika golongan I tanpa hak'],
  ['610', '1', 'a', 'Memproduksi/mengimpor/mengekspor/menyalurkan narkotika golongan I tanpa hak'],
];

function normalisasiHurufV470(h) {
  const s = String(h == null ? '' : h).trim().toLowerCase()
    .replace(/^huruf\s+/, '').replace(/[^a-z]/g, '');
  return s ? s.slice(0, 2) : null;
}
function normalisasiAyatV470(a) {
  const s = String(a == null ? '' : a).trim()
    .replace(/^ayat\s*/i, '').replace(/[()]/g, '').trim();
  return s || null;
}
// Teks pasal lengkap satu baris referensi:
// "Pasal 477 ayat (1) huruf f UU No. 1 Tahun 2023".
function teksPasalRefV470(r) {
  if (!r || !r.pasal) return '';
  return ('Pasal ' + r.pasal
    + (r.ayat ? ' ayat (' + r.ayat + ')' : '')
    + (r.huruf ? ' huruf ' + r.huruf : '')
    + (r.undang_undang ? ' ' + r.undang_undang : '')).trim();
}
// Pecah ketikan petugas "477 ayat 1 huruf f", "Pasal 477
// (1) f", "477/1/f" menjadi pasal/ayat/huruf untuk
// pencarian persis; teks lain dikembalikan apa adanya.
function parsePasalAyatHurufV470(teksMentah) {
  const teks = String(teksMentah || '').replace(/\s+/g, ' ').trim();
  if (!teks) return null;
  let m = teks.match(/^(?:pasal\s*)?(\d+[A-Za-z]?)\s*(?:ayat\s*)?\(?\s*(\d+[A-Za-z]?)?\s*\)?\s*(?:huruf\s*)?([a-z])?\b/i);
  const adaPenanda = /pasal|ayat|huruf/i.test(teks)
    || /^\d+[A-Za-z]?\s*(\(\d+\)|\/\d+\/[a-z])\b/i.test(teks);
  if (m && adaPenanda && /^\d/.test(m[1])) {
    return { pasal: m[1], ayat: normalisasiAyatV470(m[2]),
      huruf: normalisasiHurufV470(m[3]) };
  }
  m = teks.match(/^(\d+[A-Za-z]?)\s*\/\s*(\d+[A-Za-z]?)\s*\/\s*([a-z])$/i);
  if (m) return { pasal: m[1], ayat: m[2],
    huruf: normalisasiHurufV470(m[3]) };
  return null;
}

// Terapkan rincian ke ref_tindak_pidana (idempoten, jalan
// tiap start sesudah seed v1.44): kolom huruf/deskripsi
// dipastikan, deskripsi baris KUHP 2023 yang kosong diisi
// nama bakunya, baris ayat/huruf ditambah/diperbarui
// mengikuti baris dasar pasalnya. Baris dasar dan tautan
// data lama tidak dipindah/dihapus.
function terapkanRincianKuhp2023V470(db) {
  const hasil = { tambah: 0, ubah: 0, tetap: 0,
    deskripsi_diisi: 0, tanpa_dasar: 0 };
  const tabel = db.prepare(`SELECT name FROM sqlite_master
    WHERE type='table' AND name='ref_tindak_pidana'`).get();
  if (!tabel) return hasil;
  const kolom = db.prepare(
    'PRAGMA table_info(ref_tindak_pidana)').all().map(c => c.name);
  for (const nama of ['huruf', 'deskripsi']) {
    if (!kolom.includes(nama)) {
      db.exec(`ALTER TABLE ref_tindak_pidana ADD COLUMN ${nama} TEXT`);
    }
  }
  hasil.deskripsi_diisi = db.prepare(`UPDATE ref_tindak_pidana
    SET deskripsi = COALESCE(NULLIF(TRIM(nama_baku),''), tindak_pidana, perkara)
    WHERE dasar_hukum='KUHP_BARU'
      AND (deskripsi IS NULL OR TRIM(deskripsi)='')`).run().changes;
  const dasar = db.prepare(`SELECT * FROM ref_tindak_pidana
    WHERE dasar_hukum='KUHP_BARU' AND status='AKTIF'
      AND (ayat IS NULL OR ayat='') AND (huruf IS NULL OR huruf='')
    ORDER BY id`).all();
  const petaDasar = new Map();
  for (const r of dasar) {
    if (!petaDasar.has(String(r.pasal))) {
      petaDasar.set(String(r.pasal), r);
    }
  }
  const cari = db.prepare(`SELECT * FROM ref_tindak_pidana
    WHERE dasar_hukum='KUHP_BARU' AND pasal=?
      AND COALESCE(ayat,'')=COALESCE(?,'')
      AND COALESCE(huruf,'')=COALESCE(?,'') ORDER BY id LIMIT 1`);
  const ins = db.prepare(`INSERT INTO ref_tindak_pidana
    (perkara,pasal,undang_undang,aturan_uu,pasal_uu_perkara,
     kategori,kategori_nama,tindak_pidana,perlu_dilengkapi,
     nama_baku,dasar_hukum,ayat,huruf,deskripsi,status,
     berlaku_mulai,berlaku_selesai)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const upd = db.prepare(`UPDATE ref_tindak_pidana SET
    perkara=?, undang_undang=?, aturan_uu=?, pasal_uu_perkara=?,
    kategori=?, kategori_nama=?, tindak_pidana=?,
    perlu_dilengkapi=?, nama_baku=?, deskripsi=?, status=?,
    berlaku_mulai=? WHERE id=?`);
  for (const [pasal, ayat, huruf, deskripsi]
      of RINCIAN_KUHP2023_V470) {
    const b = petaDasar.get(String(pasal));
    if (!b) { hasil.tanpa_dasar++; continue; }
    const baris = { ...b, pasal, ayat, huruf, deskripsi };
    const teks = teksPasalRefV470(baris);
    const ada = cari.get(pasal, ayat, huruf);
    if (!ada) {
      ins.run(b.perkara, pasal, b.undang_undang, b.aturan_uu,
        teks, b.kategori, b.kategori_nama, b.tindak_pidana,
        b.perlu_dilengkapi || 0, b.nama_baku, 'KUHP_BARU',
        ayat, huruf, deskripsi, 'AKTIF',
        b.berlaku_mulai || '2026-01-02', null);
      hasil.tambah++;
      continue;
    }
    const berubah = ada.deskripsi !== deskripsi
      || ada.pasal_uu_perkara !== teks
      || ada.status !== 'AKTIF'
      || String(ada.kategori ?? '') !== String(b.kategori ?? '')
      || ada.nama_baku !== b.nama_baku;
    if (!berubah) { hasil.tetap++; continue; }
    upd.run(b.perkara, b.undang_undang, b.aturan_uu, teks,
      b.kategori, b.kategori_nama, b.tindak_pidana,
      b.perlu_dilengkapi || 0, b.nama_baku, deskripsi,
      'AKTIF', b.berlaku_mulai || '2026-01-02', ada.id);
    hasil.ubah++;
  }
  return hasil;
}

module.exports = {
  RINCIAN_KUHP2023_V470,
  normalisasiHurufV470,
  normalisasiAyatV470,
  teksPasalRefV470,
  parsePasalAyatHurufV470,
  terapkanRincianKuhp2023V470,
};
