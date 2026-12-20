-- MONALISA — Seed referensi & klien CONTOH (bukan data asli)
-- Dijalankan otomatis server saat database baru dibuat (users dibuat di server.js agar password ter-hash).
-- ID user seed: 1 admin, 2 kepala, 3 kasubsi_reg, 4 Fayhsa (PK), 5 PK Contoh, 6 Kasi BKD

INSERT OR IGNORE INTO provinsi (id, nama) VALUES (1, 'DKI Jakarta');
INSERT OR IGNORE INTO kota (id, nama, provinsi_id) VALUES (1, 'Jakarta Barat', 1), (2, 'Jakarta Pusat', 1), (3, 'Jakarta Selatan', 1);
INSERT OR IGNORE INTO kecamatan (id, nama, kota_id) VALUES
  (1,'Palmerah',1),(2,'Kebon Jeruk',1),(3,'Tambora',1),(4,'Kembangan',1),
  (5,'Grogol Petamburan',1),(6,'Cengkareng',1),(7,'Taman Sari',1),(8,'Kalideres',1);
INSERT OR IGNORE INTO kelurahan (id, nama, kecamatan_id) VALUES
  (1,'Palmerah',1),(2,'Kemanggisan',1),(3,'Kebon Jeruk',2),(4,'Duri Kepa',2),
  (5,'Tambora',3),(6,'Kembangan Selatan',4),(7,'Grogol',5),(8,'Cengkareng Barat',6),
  (9,'Taman Sari',7),(10,'Kalideres',8),
  (11,'Slipi',1),(12,'Jati Pulo',1),(13,'Kota Bambu Utara',1),(14,'Kota Bambu Selatan',1),
  (15,'Kedoya Selatan',2),(16,'Kedoya Utara',2),(17,'Kelapa Dua',2),(18,'Sukabumi Utara',2),
  (19,'Sukabumi Selatan',2),
  (20,'Angke',3),(21,'Duri Selatan',3),(22,'Duri Utara',3),(23,'Jembatan Besi',3),
  (24,'Jembatan Lima',3),(25,'Kali Anyar',3),(26,'Krendang',3),(27,'Pekojan',3),
  (28,'Roa Malaka',3),(29,'Tanah Sereal',3),
  (30,'Kembangan Utara',4),(31,'Joglo',4),(32,'Meruya Selatan',4),(33,'Meruya Utara',4),
  (34,'Srengseng',4),
  (35,'Jelambar',5),(36,'Jelambar Baru',5),(37,'Tanjung Duren Selatan',5),
  (38,'Tanjung Duren Utara',5),(39,'Tomang',5),(40,'Wijaya Kusuma',5),
  (41,'Cengkareng Timur',6),(42,'Duri Kosambi',6),(43,'Kapuk',6),
  (44,'Kedaung Kali Angke',6),(45,'Rawa Buaya',6),
  (46,'Glodok',7),(47,'Keagungan',7),(48,'Krukut',7),(49,'Mangga Besar',7),
  (50,'Maphar',7),(51,'Pinangsia',7),(52,'Tangki',7),
  (53,'Kamal',8),(54,'Pegadungan',8),(55,'Semanan',8),(56,'Tegal Alur',8);

-- CONTOH, bisa diedit/dihapus di menu Referensi
INSERT OR IGNORE INTO lapas (id, nama, kota) VALUES
  (1,'Lapas Kelas I Cipinang (CONTOH)','Jakarta Timur'),
  (2,'Lapas Kelas IIA Salemba (CONTOH)','Jakarta Pusat'),
  (3,'Lapas Kelas I Tangerang (CONTOH)','Tangerang');
INSERT OR IGNORE INTO rutan (id, nama, kota) VALUES
  (1,'Rutan Kelas I Jakarta Barat (CONTOH)','Jakarta Barat'),
  (2,'Rutan Kelas I Cipinang (CONTOH)','Jakarta Timur'),
  (3,'Rutan Kelas IIA Jakarta Pusat (CONTOH)','Jakarta Pusat');

INSERT OR IGNORE INTO tindak_pidana (id, nama, pasal_lama, pasal_baru, kategori) VALUES
  (1,'Pencurian','Pasal 362 KUHP lama','Pasal 476 KUHP UU 1/2023','Harta Benda'),
  (2,'Penganiayaan','Pasal 351 KUHP lama','Pasal 466 KUHP UU 1/2023','Terhadap Orang'),
  (3,'Penipuan','Pasal 378 KUHP lama','Pasal 492 KUHP UU 1/2023','Harta Benda'),
  (4,'Narkotika (pengguna)','Pasal 127 UU 35/2009','Pasal 127 UU 35/2009 jo. KUHP UU 1/2023','Narkotika'),
  (5,'Pengeroyokan','Pasal 170 KUHP lama','Pasal 262 KUHP UU 1/2023','Terhadap Orang');

-- v1.5: tindak pidana dari file Excel Bapas (migrasi Des 2026; jumlah gabungan >= 10)
INSERT OR IGNORE INTO tindak_pidana (id, nama, kategori) VALUES
  (6,'Narkotika','Narkotika'),(7,'Senjata Api/ Senjata Tajam','Terhadap Orang'),
  (8,'Perlindungan Anak','Terhadap Anak'),(9,'Perampokan','Harta Benda'),
  (10,'Perdagangan Manusia/Trafficking','Terhadap Orang'),
  (11,'Penggelapan','Harta Benda'),
  (12,'Informasi dan Transaksi Elektronik','ITE'),
  (13,'Penggelapan dalam Jabatan','Harta Benda'),
  (14,'Penadahan','Harta Benda'),(15,'Pemalsuan Materai/Surat','Pemalsuan'),
  (16,'Perjudian','Ketertiban'),(17,'Korupsi','Korupsi'),
  (18,'Pembunuhan','Terhadap Orang'),(19,'Pencucian Uang','Pencucian Uang'),
  (20,'Kekerasan Bersama Terhadap Orang/ Barang','Terhadap Orang'),
  (21,'Kesehatan','Kesehatan'),(22,'Pemerasan','Harta Benda'),
  (23,'Psikotropika','Narkotika'),
  (24,'Penyerangan dan Perkelahian secara Berkelompok','Terhadap Orang'),
  (25,'Kesusilaan','Kesusilaan'),(26,'Cukai','Cukai'),
  (27,'Ketertiban','Ketertiban'),(28,'Terorisme','Terorisme'),
  (29,'Mata Uang','Mata Uang'),
  (30,'Peradilan Tindak Pidana Ekonomi','Ekonomi'),(31,'KDRT','Terhadap Orang'),
  (32,'Migas','Migas'),(33,'Politik/ Makar','Politik'),
  (34,'Kepemilikan Senjata Tajam dan Api','Terhadap Orang');

INSERT OR IGNORE INTO jenis_program (id, kode, nama, deskripsi) VALUES
  (1,'PB','Pembebasan Bersyarat','Integrasi sosial — UU 22/2022'),
  (2,'CB','Cuti Bersyarat','Integrasi sosial — UU 22/2022'),
  (3,'CMB','Cuti Menjelang Bebas','Integrasi sosial — UU 22/2022'),
  (4,'ASIMILASI','Asimilasi','Pembinaan di luar Lapas — UU 22/2022'),
  (5,'DIVERSI','Diversi Anak','UU 11/2012 SPPA'),
  (6,'PENGAWASAN','Pidana Pengawasan','KUHP UU 1/2023 Pasal 75-77, maks 36 bulan'),
  (7,'KERJA_SOSIAL','Pidana Kerja Sosial','KUHP UU 1/2023 Pasal 85, 8-240 jam');

-- ============ v1.3: jenis Litmas Bapas Kelas I Jakarta Barat ============
-- Batas hari kerja per SE Litmas PAS-1736.PK.07.01/2026 (7 hari kerja dewasa /
-- 3 hari kerja anak), dirinci per jenis layanan Bapas Jakbar. Kategori 'Umum'
-- berarti jenis ini bisa menyangkut Dewasa maupun Anak.
INSERT OR IGNORE INTO jenis_litmas (kode, nama, hari_kerja, tahap, kategori) VALUES
  ('DIVERSI','Diversi',3,'PRA_AJUDIKASI','Anak'),
  ('SIDANG','Sidang Pengadilan',3,'AJUDIKASI','Anak'),
  ('DIVERSI_PENGADILAN','Diversi Pengadilan',3,'AJUDIKASI','Anak'),
  ('PERADILAN_ANAK','Peradilan Anak',3,'PRA_AJUDIKASI','Anak'),
  ('ANAK_DI_BAWAH_12','Anak di Bawah 12 Tahun',3,'PRA_AJUDIKASI','Anak'),
  ('PERAWATAN_LPAS','Perawatan di LPAS',3,'PRA_AJUDIKASI','Anak'),
  ('PEMBINAAN_LPKA','Pembinaan di LPKA',7,'PASCA_AJUDIKASI','Anak'),
  ('SAKSI_KORBAN','Saksi/Korban',7,'PASCA_AJUDIKASI','Umum'),
  ('ASIMILASI_PIHAK3','Asimilasi Pihak Ke-3',7,'PASCA_AJUDIKASI','Umum'),
  ('CUTI_KELUARGA','Cuti Mengunjungi Keluarga',7,'PASCA_AJUDIKASI','Umum'),
  ('ASIMILASI_NON_PIHAK3','Asimilasi Non-Pihak Ke-3',7,'PASCA_AJUDIKASI','Umum'),
  ('ASIMILASI','Asimilasi',7,'PASCA_AJUDIKASI','Umum'),
  ('PB','Pembebasan Bersyarat (PB)',7,'PASCA_AJUDIKASI','Dewasa'),
  ('CB','Cuti Bersyarat (CB)',7,'PASCA_AJUDIKASI','Dewasa'),
  ('CMB','Cuti Menjelang Bebas (CMB)',7,'PASCA_AJUDIKASI','Dewasa'),
  ('MUTASI','Mutasi/Pindah',7,'PASCA_AJUDIKASI','Umum'),
  ('PEMBIMBINGAN_AWAL','Pembimbingan Tahap Awal',7,'PASCA_AJUDIKASI','Umum'),
  ('PERADILAN_DEWASA','Proses Peradilan Dewasa',7,'AJUDIKASI','Dewasa'),
  ('PELAYANAN_RUTAN','Pelayanan Rutan',7,'PASCA_AJUDIKASI','Dewasa'),
  ('PEMBINAAN_AWAL','Pembinaan Awal',7,'PASCA_AJUDIKASI','Umum'),
  ('PRA_PENUNTUTAN','Pra-Penuntutan',7,'PRA_AJUDIKASI','Dewasa'),
  ('PENDAMPINGAN','Pendampingan',7,'PRA_AJUDIKASI','Umum'),
  ('ANTAR_BAPAS','Litmas Antar-Bapas',7,'PASCA_AJUDIKASI','Umum'),
  -- v1.5: jenis Litmas baru dari file Litmas (perlu konfirmasi Fayhsa)
  ('ASESMEN','Asesmen',7,'PASCA_AJUDIKASI','Umum'),
  ('PERUBAHAN_PIDANA','Perubahan Pidana',7,'PASCA_AJUDIKASI','Umum'),
  ('GRASI','Grasi',7,'PASCA_AJUDIKASI','Umum');

INSERT OR IGNORE INTO mitra (id, nama, jenis, alamat, kecamatan_id) VALUES
  (1,'Panti Asuhan Kasih Bunda (CONTOH)','Lembaga Sosial','Jl. Contoh No. 1, Palmerah',1),
  (2,'Masjid Al-Ikhlas Palmerah (CONTOH)','Tempat Ibadah','Jl. Contoh No. 2, Palmerah',1),
  (3,'Taman Kota Kebon Jeruk (CONTOH)','Fasilitas Umum','Jl. Contoh No. 3, Kebon Jeruk',2),
  (4,'Balai Latihan Kerja Jakarta Barat (CONTOH)','Pelatihan Kerja','Jl. Contoh No. 4, Kembangan',4);

-- Klien CONTOH (pk_id 5 = Fayhsa, 6 = PK Contoh)
-- v1.3 koreksi SE 208/PAS-147: Buku Register hanya 3 buku (DEWASA/ANAK/
-- ANAK_LT12). Contoh lama memakai kode_buku dari kategorinya saja
-- (Rina lahir 2008-03-03 — usianya 18 thn di 2026, tapi kategorinya Anak,
-- jadi tetap ANAK; aturan usia <12 hanya dipakai untuk registrasi baru).
INSERT OR IGNORE INTO klien (id, no_registrasi, nama, nik, tgl_lahir, jenis_kelamin, kategori, alamat, provinsi_id, kota_id, kecamatan_id, kelurahan_id, no_hp, penjamin_nama, penjamin_hubungan, penjamin_hp, tindak_pidana_id, pasal, jenis_program, asal, tgl_mulai, tgl_akhir, masa_pengawasan_bulan, pk_id, status, asesmen_risiko, catatan, is_contoh, created_by, kode_buku, no_urut_buku) VALUES
  (1,'REG-2026-001','Budi Santoso (CONTOH)','3173010101900001','1990-01-01','L','Dewasa','Jl. Contoh No. 10',1,1,1,1,'081200000001','Siti Aminah','Ibu','081200000002',1,'Pasal 476 KUHP UU 1/2023','KERJA_SOSIAL','Rutan Kelas I Jakarta Barat (CONTOH)','2026-01-05','2026-07-05',NULL,5,'Pembimbingan','Sedang','Contoh untuk tes. Bukan data asli.',1,1,'DEWASA',1),
  (2,'REG-2026-002','Andi Pratama (CONTOH)','3173020201850002','1985-02-02','L','Dewasa','Jl. Contoh No. 20',1,1,2,3,'081200000003','Dewi Lestari','Istri','081200000004',3,'Pasal 492 KUHP UU 1/2023','PENGAWASAN','Lapas Kelas I Cipinang (CONTOH)','2026-01-10','2028-01-10',24,5,'Pembimbingan','Rendah','Contoh untuk tes. Bukan data asli.',1,1,'DEWASA',2),
  (3,'REG-2026-003','Rina Maharani (CONTOH)','3173030308100003','2008-03-03','P','Anak','Jl. Contoh No. 30',1,1,3,5,'081200000005','Agus Wijaya','Ayah','081200000006',2,'Pasal 466 KUHP UU 1/2023','DIVERSI','Polres Metro Jakarta Barat (CONTOH)','2026-02-01','2026-08-01',NULL,6,'Pembimbingan','Sedang','Contoh untuk tes. Bukan data asli.',1,1,'ANAK',1);

INSERT OR IGNORE INTO litmas (id, klien_id, no_permintaan, pemohon, tgl_permintaan, deadline, pk_id, jalur_kuhap, pasal54, status, rekomendasi) VALUES
  (1,1,'LIT-2026-001','PN Jakarta Barat (CONTOH)','2026-01-02','2026-01-20',5,'Keadilan Restoratif','Mempertimbangkan latar keluarga & penyesalan klien','Selesai','Layak menjalani Pidana Kerja Sosial 120 jam'),
  (2,2,'LIT-2026-002','Lapas Kelas I Cipinang (CONTOH)','2026-01-08','2026-01-25',5,'Pengakuan Bersalah','Mempertimbangkan kerja sama & itikad baik','Diproses','Dipertimbangkan untuk Pidana Pengawasan');

-- v1.3: kedudukan hukum awal klien contoh (agar Profil 360 / riwayat tidak
-- kosong; klien contohnya sendiri tidak diubah).
INSERT OR IGNORE INTO kedudukan_hukum (id, klien_id, tahap, jenis, program, tgl_mulai, pk_id, status, created_by) VALUES
  (1,1,'PASCA_AJUDIKASI','Pembimbingan','KERJA_SOSIAL','2026-01-05',5,'Aktif',1),
  (2,2,'PASCA_AJUDIKASI','Pembimbingan','PENGAWASAN','2026-01-10',5,'Aktif',1),
  (3,3,'PRA_AJUDIKASI','Diversi','DIVERSI','2026-02-01',6,'Aktif',1);

INSERT OR IGNORE INTO jadwal (id, klien_id, jenis, tanggal, keterangan, status, created_by) VALUES
  (1,1,'Wajib Lapor','2026-12-02','Wajib lapor mingguan','Terjadwal',5),
  (2,1,'Home Visit','2026-12-05','Kunjungan ke rumah penjamin','Terjadwal',5),
  (3,2,'Konseling','2026-12-03','Konseling kepribadian','Terjadwal',5);

INSERT OR IGNORE INTO kerja_sosial (id, klien_id, mitra_id, total_jam, jam_selesai, tgl_mulai, tgl_selesai, status) VALUES
  (1,1,1,120,40,'2026-01-06',NULL,'Berjalan');

INSERT OR IGNORE INTO program_kerja (id, klien_id, nama_program, mitra_id, jenis, status) VALUES
  (1,1,'Pelatihan Barista (CONTOH)',4,'Pelatihan Kerja','Berjalan'),
  (2,2,'Pelatihan Las Dasar (CONTOH)',4,'Pelatihan Kerja','Berjalan');

INSERT OR IGNORE INTO aktivitas (id, klien_id, user_id, aksi, detail) VALUES
  (1,1,1,'Registrasi klien','Klien CONTOH didaftarkan dengan program Pidana Kerja Sosial'),
  (2,1,5,'Litmas selesai','Litmas LIT-2026-001 selesai, rekomendasi kerja sosial 120 jam'),
  (3,2,1,'Registrasi klien','Klien CONTOH didaftarkan dengan program Pidana Pengawasan 24 bulan');

-- ============ v1.2 (CONTOH) ============
-- Sidang TPP contoh. sidang_klien TIDAK diisi di seed agar Litmas contoh tidak terkunci
-- (satu Litmas hanya bisa diajukan sekali ke sidang aktif).
INSERT OR IGNORE INTO sidang_tpp (id, no_sidang, tanggal, tempat, ketua, peserta, status, created_by) VALUES
  (1,'TPP-2026-001','2026-12-10','Bapas Jakarta Barat','Kepala Bapas (CONTOH)','Kasi Bimbingan Klien Dewasa (BKD), Kasubsi Bimbingan Kemasyarakatan Dewasa, PK','Terjadwal',2);
INSERT OR IGNORE INTO asesmen_kerja (id, klien_id, tanggal, tingkat_kemandirian, keterampilan, minat, catatan, created_by) VALUES
  (1,1,'2026-12-01','Cukup Mandiri','Barista dasar','Kuliner','Contoh asesmen kerja. Bukan data asli.',5);
INSERT OR IGNORE INTO penempatan_kerja (id, klien_id, mitra_id, posisi, jenis, tgl_mulai, status, catatan, created_by) VALUES
  (1,1,4,'Asisten Barista','Kerja','2026-12-01','Aktif','Contoh penempatan kerja. Bukan data asli.',5);
INSERT OR IGNORE INTO catatan_bimbingan (id, jadwal_id, klien_id, tanggal, catatan, created_by) VALUES
  (1,1,1,'2026-12-02','Klien hadir wajib lapor tepat waktu, sikap kooperatif. Contoh. Bukan data asli.',5);
INSERT OR IGNORE INTO evaluasi_klien (id, klien_id, periode, tanggal, aspek, nilai, catatan, created_by) VALUES
  (1,1,'2026-12','2026-12-01','Kepatuhan wajib lapor','Baik','Contoh evaluasi. Bukan data asli.',5);
-- Usulan pencabutan contoh SENGAJA tidak di-seed (bisa membingungkan).
