# CATATAN-v127-teks.md — Log perubahan teks v1.27 (gaya Stripe + arah clean)

Dibuat builder v1.27, 12 Des 2026, di salinan uji `~/workspace/monalisa-v127-test/`.
Sumber: `~/workspace/rancangan-v127.md` §3 + `~/workspace/v127-text-inventory.txt`
(107 hint, 32 subtitle, 34 title). Aturan: bila ragu, PERTAHANKAN; teks bermakna
kerja (deadline, SLA, status, angka, aturan hukum, syarat wajib) TIDAK dihapus —
paling jauh dipendekkan tanpa mengubah makna. Kutipan panel kanan login TIDAK disentuh.
Semua label tombol/aksi, header tabel, label form, nama menu, teks status, teks
hukum/keputusan, angka, dan handler `onclick` TETAP (kecuali yang dicatat di bawah).

Format: Lokasi | Teks lama | Teks baru / HAPUS | Alasan (satu baris).
Teks dinamis (`${...}`) ditulis apa adanya; di log, potongan dinamis yang tidak
berubah kadang diringkas — bandingkan dengan diff `app.js` untuk teks persisnya.

## §3.1 Subjudul

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:576 | Ringkasan pembimbingan & alur kerja hari ini | HAPUS | Beranda — kosong, hero sudah menyapa + tanggal |
| app.js:577 | Daftar klien, pencarian, dan registrasi klien baru | Daftar & registrasi klien | Pendekkan per tabel §3.1 |
| app.js:578 | Baris impor yang perlu diverifikasi manual — benahi, lalu terapkan ke data | Baris impor untuk diverifikasi | Pendekkan per tabel §3.1 |
| app.js:579 | Data registrasi, klien, penjamin, layanan & tugas | Registrasi, klien, penjamin & layanan | Pendekkan per tabel §3.1 |
| app.js:579 | Antrean penerimaan, verifikasi dokumen, penjamin, layanan & penunjukan PK | Antrean penerimaan & penunjukan PK | Pendekkan per tabel §3.1 |
| app.js:581 | Tugas pembimbingan yang ditugaskan kepada Anda | Tugas Anda | Pendekkan per tabel §3.1 |
| app.js:582 | Semua tugas PK: penugasan, pengalihan & pembuatan tugas | Penugasan & pengalihan tugas | Pendekkan per tabel §3.1 |
| app.js:584 | Daftar Litmas, penugasan PK, dan alur penelitian | Daftar & penugasan Litmas | Pendekkan per tabel §3.1 |
| app.js:585 | Detail sidang, peserta, keputusan & berita acara | Peserta, keputusan & berita acara | Pendekkan per tabel §3.1 |
| app.js:586 | Kasus yang lolos anev dan menunggu tanggal sidang — tanggal ditentukan PK pemilik kasus | Menunggu tanggal sidang | Pendekkan per tabel §3.1 |
| app.js:587 | Monitoring real-time pekerjaan PK | Pipeline, beban PK & perhatian | Pendekkan per tabel §3.1 |
| app.js:588 | Monitoring real-time pekerjaan PK: pipeline per tahap, beban per PK & alur yang butuh perhatian | Pipeline, beban PK & perhatian | Pendekkan per tabel §3.1 |
| app.js:589 | Sebaran klien aktif per kecamatan & kelurahan Jakarta Barat — angka agregat, bukan alamat perorangan | Klien aktif per kecamatan & kelurahan | Pendekkan per tabel §3.1 |
| app.js:590 | Asesmen kemandirian, program, penempatan & rekap mitra | Asesmen, program & mitra | Pendekkan per tabel §3.1 |
| app.js:591 | Agenda jadwal, catatan bimbingan & evaluasi berkala | Jadwal, catatan & evaluasi | Pendekkan per tabel §3.1 |
| app.js:592 | Alur izin luar kota / luar negeri, dokumen & pengawasan pelaksanaan | Dokumen & pengawasan | Pendekkan per tabel §3.1 |
| app.js:592 | Permohonan izin klien: alur berjenjang, dokumen, dan pengawasan pelaksanaan | Permohonan & pengawasan izin | Pendekkan per tabel §3.1 |
| app.js:593 | Jenis pengawasan (berkala/insidentil/berbasis risiko/terpadu) + prosedur 5 langkah | Pengawasan berkala & insidentil | Pendekkan per tabel §3.1 |
| app.js:594 | Tahapan 1/4–3/4, klasifikasi risiko ber-riwayat & matriks program pengakhiran | Tahapan, klasifikasi & matriks | Pendekkan per tabel §3.1 |
| app.js:595 | Anggota, rapat berkala & info keberadaan klien berjenjang | Anggota & rapat berkala | Pendekkan per tabel §3.1 |
| app.js:595 | Pengawasan berbasis masyarakat: pemerintah setempat, Babinsa, Babinkamtibmas & tokoh masyarakat | Pengawasan berbasis masyarakat | Pendekkan per tabel §3.1 |
| app.js:597 | Rekap bulanan administratif MONALISA | Rekap bulanan | Pendekkan per tabel §3.1 |
| app.js:598 | Agenda gabungan: Litmas, jadwal, sidang & akhir bimbingan | Litmas, jadwal, sidang & akhir bimbingan | Pendekkan per tabel §3.1 |
| app.js:599 | Master data dropdown — bukan ketik bebas | Master data dropdown | Pendekkan per tabel §3.1 |
| app.js:600 | Akun, peran, seksi, pangkat, jabatan & bagian | Akun, peran, seksi & jabatan | Pendekkan per tabel §3.1 |
| app.js:601 | Matriks hak akses modul × peran — hanya Admin TU | Matriks modul × peran | Pendekkan per tabel §3.1 |
| app.js:602 | Tugas & fungsi pegawai — hak akses per fungsi (hanya Admin TU) | Hak akses per fungsi | Pendekkan per tabel §3.1 |
| app.js:1470 | Ringkasan, Litmas, jadwal, dokumen & timeline klien | Ringkasan & timeline klien | Pendekkan per tabel §3.1 |
| app.js:3344 | Detail sidang, peserta, keputusan & berita acara | Peserta, keputusan & berita acara | Pendekkan per tabel §3.1 |
## §3.3 Tooltip title

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:649 |  title="Klik untuk melihat Daftar Klien" | HAPUS | HAPUS — redundan, kartu sudah bisa diklik + ada chevron |
| app.js:649 |  title="Aktif = terdaftar pembimbingan (SK/penetapan) dan pembimbingan berjalan; Berakhir = terdaftar tapi sudah berakhir, atau bebas murni; Belum aktif = belum terdaftar pembimbingan" | HAPUS | HAPUS (§3.4 — hapus title panjang baris sub kartu stat pertama; definisi tetap di Laporan & Statistik) |
| app.js:649 |  title="Bebas Murni = Litmas selesai dan masa pidana sudah lewat — sub-hitungan di dalam Berakhir, klik untuk melihat daftarnya" | HAPUS | HAPUS (§3.4; definisi tetap di Laporan & Statistik) |
| app.js:649 |  title="Aktif terverifikasi = klien aktif yang kedudukannya tertaut ke registrasi klien aktif (B1) yang selesai dengan dasar hukum tercatat" | HAPUS | HAPUS (§3.4; definisi tetap di Laporan & Statistik) |
| app.js:649 |  title="Residivis (data) = penanda lama dari data impor; Berakhir lalu aktif lagi = klien yang punya kedudukan Selesai dan Aktif" | HAPUS | HAPUS (§3.4; definisi tetap di Laporan & Statistik) |
| app.js:650 |  title="Klik untuk melihat Litmas yang masih berjalan — Litmas 2026 ke bawah dianggap sudah selesai, hanya Litmas 2027+ atau tanpa tanggal permintaan yang dihitung berjalan" |  title="Litmas 2026 ke bawah dianggap sudah selesai." | PENDEKKAN — buang "Klik untuk melihat…", pertahankan aturan Litmas berjalan |
| app.js:651 |  title="Klik untuk melihat Agenda hari ini" | HAPUS | HAPUS — redundan, kartu sudah bisa diklik + ada chevron |
| app.js:652 |  title="Klik untuk melihat klien aktif yang masa bimbingannya berakhir dalam 30 hari" | HAPUS | HAPUS — redundan, kartu sudah bisa diklik + ada chevron |
| app.js:699 |  title="Jadwal turunan — dihitung dari tanggal mulai pembimbingan, bukan jadwal manual" |  title="Jadwal turunan dari tanggal mulai pembimbingan." | PENDEKKAN ≤12 kata — definisi istilah |
| app.js:1081 |  title="Keaktifan: Aktif = terdaftar pembimbingan (SK/penetapan) dan pembimbingan berjalan; Belum aktif = belum terdaftar pembimbingan; Berakhir = terdaftar lalu berakhir, atau bebas murni (Litmas selesai, masa pidana lewat)" |  title="Aktif = terdaftar & berjalan. Belum aktif = belum terdaftar. Berakhir = terdaftar lalu berakhir." | PENDEKKAN — definisi filter, lengkapnya di Laporan & Statistik |
| app.js:1082 |  title="Filter kecamatan klien" | HAPUS | HAPUS — hanya mengulang label terlihat |
| app.js:1083 |  title="Filter PK penanggung jawab" | HAPUS | HAPUS — hanya mengulang label terlihat |
| app.js:2986 |  title="Tahun Litmas (tahun tanggal permintaan). Default 2027 — Litmas 2026 dipisah, bukan dihapus." |  title="Default 2027 — Litmas 2026 dipisah, bukan dihapus." | PENDEKKAN — label select sudah menjelaskan "Tahun Litmas" |
| app.js:2988 |  title="Filter kategori klien" | HAPUS | HAPUS — hanya mengulang label terlihat |
| app.js:2989 |  title="Filter kecamatan klien" | HAPUS | HAPUS — hanya mengulang label terlihat |
| app.js:2990 |  title="Filter jenis Litmas" | HAPUS | HAPUS — hanya mengulang label terlihat |
| app.js:3236 |  title="Sidang harus berstatus Selesai dulu (keputusan sudah ada) sebelum laporan dikirim" |  title="Sidang harus berstatus Selesai dulu sebelum laporan dikirim." | PENDEKKAN ≤12 kata — aturan gerbang kirim tetap |
| app.js:4220 |  title="Jadwal turunan — dihitung dari tanggal mulai pembimbingan, bukan jadwal manual" |  title="Jadwal turunan dari tanggal mulai pembimbingan." | PENDEKKAN ≤12 kata — definisi istilah |
## §2.2 Kartu stat

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:649 | <div class="stat accent-green clickable" | <div class="stat clickable" | Hapus aksen per kartu — aksen tunggal emas (§2.2) |
| app.js:649 | <div class="stat-icon">${ico('users', 20)}</div> | HAPUS | Hapus ikon stat dashboard (sesuai preview) |
| app.js:649 | <span>${labelKlien}</span> | <span class="stat-label">${labelKlien}</span> | Label untuk chevron › via CSS |
| app.js:650 | <div class="stat-icon">${ico('doc', 20)}</div> | HAPUS | Hapus ikon stat dashboard (sesuai preview) |
| app.js:650 | <span>Litmas berjalan</span> | <span class="stat-label">Litmas berjalan</span> | Label untuk chevron › via CSS |
## §3.4 Sub kartu

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:650 | <div class="stat-sub">${d.litmasDeadline.length} mendekati deadline</div> | <div class="stat-sub">Belum terkirim ke Srikandi</div> | Sub kartu Litmas berjalan per §3.4 (sesuai preview); hitungan deadline tetap terlihat di kartu "Litmas mendekati deadline" + Agenda |
## §2.2 Kartu stat

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:651 | <div class="stat accent-gold clickable" | <div class="stat clickable" | Hapus aksen per kartu — aksen tunggal emas (§2.2) |
| app.js:651 | <div class="stat-icon">${ico('cal', 20)}</div> | HAPUS | Hapus ikon stat dashboard (sesuai preview) |
| app.js:651 | <span>Jadwal hari ini</span> | <span class="stat-label">Jadwal hari ini</span> | Label untuk chevron › via CSS |
| app.js:652 | <div class="stat accent-amber clickable" | <div class="stat clickable" | Hapus aksen per kartu — aksen tunggal emas (§2.2) |
| app.js:652 | <div class="stat-icon">${ico('clock', 20)}</div> | HAPUS | Hapus ikon stat dashboard (sesuai preview) |
| app.js:652 | <span>Klien hampir selesai</span> | <span class="stat-label">Klien hampir selesai</span> | Label untuk chevron › via CSS |
## §2.1 Tombol

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:1181 | <button class="primary sm" onclick="show('profil',${k.id})">Profil 360 →</button> | <button class="ghost sm" onclick="show('profil',${k.id})">Profil 360 →</button> | "Tetapkan PK" (emas) tetap satu-satunya tombol isi di sel aksi; "Profil 360 →" jadi ghost |
| app.js:122 | <button class="danger" onclick="closeModal(); window._confirmOk | <button class="danger solid" onclick="closeModal(); window._confirmOk | Konfirmasi generik (satu-satunya aksi konfirmasi di modal) |
| app.js:1765 | <button class="danger" onclick="submitPenolakan( | <button class="danger solid" onclick="submitPenolakan( | Tolak Pendaftaran — satu-satunya tombol di kelompoknya |
| app.js:2447 | <button class="danger" onclick="askHapusRefBaru( | <button class="danger" onclick="askHapusRefBaru( (TETAP — DIPERBAIKI putaran verifier F1a: `danger solid` → `danger` saja, gaya soft merah; kelompok itu tinggal 1 tombol isi (Simpan), sesuai §2.1) | DIPERBAIKI (F1a) — Hapus referensi di modal jadi soft merah; Simpan tetap satu-satunya tombol isi |
| app.js:4407 | <button class="danger" onclick="openRegTolakModal( | <button class="danger solid" onclick="openRegTolakModal( | Tolak Berkas — satu-satunya tombol di kelompoknya |
| app.js:4436 | <button class="danger" onclick="document.getElementById('regTolakForm').requestSubmit()"> | <button class="danger solid" onclick="document.getElementById('regTolakForm').requestSubmit()"> | Tolak di modal — konfirmasi, berdampingan dengan Batal (ghost) |
| app.js:4565 | <button class="danger" onclick="openRegWizTolakModal()"> | <button class="danger solid" onclick="openRegWizTolakModal()"> | Tolak Berkas wizard — satu-satunya tombol di kelompoknya |
| app.js:5798 | <button class="danger" onclick="perbTolakPanel( | <button class="danger" onclick="perbTolakPanel( (TETAP — DIPERBAIKI putaran verifier F1b: `danger solid` → `danger` saja, gaya soft merah) | DIPERBAIKI (F1b) — Tolak Baris jadi soft merah. PENGECUALIAN EKSPLISIT §2.1: pasangan [Simpan Perubahan primary][Terapkan ke Data gold] di footer modal detail perbaikan tetap dua tombol isi, karena keduanya aksi konsekuensial berurutan yang sudah ada sebelum v1.27 (bukan dibuat v1.27); yang diperbaiki hanya tombol ketiga (Tolak Baris) agar tidak ada 3 tombol isi |
| app.js:5957 | <button class="danger" onclick="submitPerbTolak( | <button class="danger solid" onclick="submitPerbTolak( | Tolak Baris di modal — konfirmasi, berdampingan dengan Kembali (ghost) |
| app.js:6670 | <button class="danger" onclick="document.getElementById('dpoForm').requestSubmit()"> | <button class="danger solid" onclick="document.getElementById('dpoForm').requestSubmit()"> | Tetapkan DPO di modal — konfirmasi, berdampingan dengan Batal (ghost) |
## §2.2 Kartu stat

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:3829 | <span>pelanggaran • ${esc(r.klien_nama)}</span> | <span class="stat-keep">pelanggaran • ${esc(r.klien_nama)}</span> | Nama klien di label stat dikecualikan dari uppercase (.stat-keep) |
## §2.9 Fuse

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:1148 | <div class="card" style="margin-top:10px"><p style="margin:0 0 6px"><b>Mungkin maksud Anda:</b> <span class="muted small">nama mirip (toleran salah ketik) — klik untuk membuka Profil 360.</span></p> | <div class="card saran-box" style="margin-top:10px"><p style="margin:0 0 6px"><b>Mungkin maksud Anda:</b> <span class="muted small">Nama mirip — klik untuk membuka Profil 360.</span></p> | Sub dipendekkan per §2.9 ("toleran salah ketik" sudah jelas dari judul); kartu jadi .saran-box (padding 16px) |
| app.js:1149 | <button class="linklike" onclick="show('profil',${s.id})"> | <button class="linklike saran-item" onclick="show('profil',${s.id})"> | Item saran jadi pill emas lembut (.saran-item) |
## §3.2 Hint

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:689 | Data klien besar (&gt;500): donut di atas memakai rekap program dari Laporan bulan berjalan. Rincian keaktifan per klien tersedia di menu Klien (pagination) dan Laporan &amp; Statistik. | Donat memakai rekap program bulan berjalan. | PENDEKKAN per §3.2 (kasus bernama) |
| app.js:889 | Angka di atas agregat wilayah dalam cakupan Anda${ME && ME.peran === 'PK' ? ' (caseload Anda)' : ''}. Poligon di peta adalah batas wilayah resmi (BIG/Kemendagri), bukan alamat klien. | Angka agregat wilayah dalam cakupan Anda. | PENDEKKAN per §3.2 (kasus bernama); kalimat poligon tercakup hint peta 988 |
| app.js:988 | Wilayah di peta digambar sebagai poligon batas kecamatan/kelurahan yang sebenarnya (data BIG/Kemendagri), bukan alamat rumah klien. Peta hanya menampilkan jumlah agregat — tidak ada nama atau alamat perorangan. ${d.tanpaWilayah.aktif ? `${d.tanpaWilayah.aktif} klien aktif belum punya kecamatan di data (baris “Tanpa kecamatan” di tabel bawah).` : 'Semua klien aktif dalam cakupan sudah punya kecamatan.'} | Peta memakai poligon batas wilayah (BIG/Kemendagri), bukan alamat rumah klien. | PENDEKKAN per §3.2 (kasus bernama); hitungan "tanpa kecamatan" tetap terlihat di baris tabel bawah |
| app.js:1088 | Lencana Sedang dalam Pembimbingan = klien aktif — terdaftar pembimbingan (SK/penetapan) dan pembimbingan berjalan. &nbsp;•&nbsp; Belum aktif = belum terdaftar pembimbingan (masih Litmas/pengadilan atau menunggu registrasi). &nbsp;•&nbsp; Berakhir = terdaftar lalu berakhir, atau Bebas Murni (Litmas selesai, masa pidana sudah lewat). &nbsp;•&nbsp; Lencana R = Residivis (data) — penanda lama dari data impor &nbsp;•&nbsp; Aktif lagi = pernah berakhir lalu aktif lagi — punya kedudukan Selesai dan Aktif. Keduanya bisa muncul bersamaan. | Sedang dalam Pembimbingan = klien aktif. Belum aktif = belum terdaftar pembimbingan. | PENDEKKAN per §3.2 (kasus bernama); definisi lengkap (Berakhir/Bebas Murni/R/Aktif lagi) tetap di Laporan & Statistik |
| app.js:1237 | Dicentang bila klien pernah menjalani pidana sebelumnya — tampil sebagai badge "R" di Buku Register &amp; daftar klien. | Dicentang bila klien pernah menjalani pidana sebelumnya. | PENDEKKAN jadi satu klausa; tampilan badge "R" sudah terlihat di UI |
| app.js:1239 | Langkah 1 dari 5 — identitas dasar klien. Tanda * wajib diisi. | Tanda * wajib diisi. | PENDEKKAN — "Langkah 1 dari 5" duplikasi stepper wizard; aturan wajib isi dipertahankan |
| app.js:1270 | Penjamin tidak dicatat di sini — penjamin dicatat pada tahap Litmas (lihat form Litmas), kondisional/wajib bila program mensyaratkan penjamin. | Penjamin dicatat di tahap Litmas; wajib bila program mensyaratkan. | PENDEKKAN — syarat penjamin dipertahankan (§3.2) |
| app.js:1273 | Ketik nomor pasal — tindak pidana &amp; kategori terisi otomatis dari referensi. | Tindak pidana &amp; kategori terisi otomatis dari referensi. | PENDEKKAN — "ketik nomor pasal" sudah jelas dari label + placeholder |
| app.js:1282 | Pilih jenis program — aturan KUHP akan muncul sesuai program. | Aturan KUHP muncul sesuai program. | PENDEKKAN jadi satu klausa |
| app.js:1287 | PK yang ditunjuk menjadi penanggung jawab pembimbingan dan penyusun Litmas klien ini. | PK penanggung jawab pembimbingan &amp; penyusun Litmas. | PENDEKKAN jadi satu klausa |
| app.js:1295 | Verifikasi keabsahan &amp; kelengkapan surat pengantar. Bila ada yang "Belum Lengkap" atau "Tidak Ada", pendaftaran dapat ditolak secara tertulis dengan alasan. | Bila dokumen "Belum Lengkap"/"Tidak Ada", pendaftaran dapat ditolak tertulis. | PENDEKKAN — aturan penolakan tertulis dipertahankan |
| app.js:1303 | Alasan ini dikirim bersama pendaftaran bila ada dokumen "Belum Lengkap" atau "Tidak Ada". Penolakan resmi dapat dicatat dari Profil 360 setelah klien tersimpan. | Alasan dikirim bersama pendaftaran bila ada dokumen tidak lengkap. | PENDEKKAN — fakta kerja dipertahankan, kalimat kedua (Profil 360) sudah jelas dari alur |
| app.js:1590 | Data hasil migrasi dari file Excel Bapas (Des 2026). Detail lengkap tersimpan di arsip (legacy_json). | Data hasil migrasi dari file Excel Bapas (Des 2026). | PENDEKKAN — hapus sebutan internal "legacy_json" (aturan AGENTS.md butir 7) |
| app.js:1663 | Kedudukan baru menjadi kedudukan aktif klien; kedudukan sebelumnya tetap tersimpan di riwayat. Tahap (pra/ajudikasi/pasca) dihitung otomatis dari program &amp; keadaan — tidak dipilih manual. | Kedudukan baru menjadi kedudukan aktif; tahap dihitung otomatis. | PENDEKKAN — kalimat "dihitung otomatis" dipertahankan (§3.2); riwayat terlihat di UI |
| app.js:1687 | Kedudukan ditutup dengan tanggal akhir &amp; status — tetap tercatat di riwayat. | Kedudukan ditutup dengan tanggal akhir &amp; status. | PENDEKKAN — "tetap tercatat di riwayat" sudah terlihat di UI |
| app.js:1725 | Nomor disalin dari Dokumen Penerimaan Klien (bukan dari PDF Srikandi). Setelah registrasi dibuat, lanjutkan tahapnya (TERDAFTAR → … → SELESAI) dan assign layanan Pembimbingan dari modul Registrasi — tahap kedudukan menjadi Pasca-Ajudikasi otomatis. | Nomor dari Dokumen Penerimaan Klien; tahap Pasca-Ajudikasi otomatis. | PENDEKKAN — sumber nomor + "otomatis" dipertahankan; urutan tahap terlihat di stepper |
| app.js:2080 | Ketik nomor pasal — tindak pidana &amp; kategori terisi otomatis dari referensi tindak pidana. | Tindak pidana &amp; kategori terisi otomatis dari referensi. | PENDEKKAN — cabang else (bila pasal belum tersimpan) |
| app.js:2143 | Litmas yang berstatus Selesai memajukan klien ke tahap Rekomendasi di pipeline. Litmas adalah living document — setiap perubahan rekomendasi tersimpan di Riwayat Revisi. | Litmas Selesai memajukan klien ke tahap Rekomendasi. | PENDEKKAN — penjelasan "living document" sudah terlihat di tab Riwayat Revisi |
| app.js:2175 | Wajib Lapor di Bapas Jakarta Barat dijadwalkan bulanan — tanggal default diisi otomatis (jadwal terakhir + 1 bulan). Jadwal yang dibuat hari ini akan muncul di Jadwal hari ini pada Beranda. | Wajib Lapor bulanan — tanggal default = jadwal terakhir + 1 bulan. | PENDEKKAN — fakta jadwal bulanan + default dipertahankan; kalimat kedua sudah terlihat di Beranda |
| app.js:2444 | Nama kategori dihitung otomatis dari nomor kategori. Baris tanpa kategori/tindak pidana ditandai "perlu dilengkapi". | Baris tanpa kategori/tindak pidana ditandai "perlu dilengkapi". | PENDEKKAN — perilaku otomatis sudah terlihat di tabel |
| app.js:2445 | Tabel lama yang dipakai dropdown Tindak Pidana di form registrasi. Untuk referensi pasal lengkap (449 baris), pakai tab "Tindak Pidana (Pasal)". | Referensi pasal lengkap (449 baris) ada di tab "Tindak Pidana (Pasal)". | PENDEKKAN — angka 449 baris dipertahankan |
| app.js:2446 | Kode dipakai membaca nomor register Litmas lama (mis. Lit.PB.An). "Assesment" sama dengan "Asesmen" (digabung). | Kode dipakai membaca nomor register Litmas lama. | PENDEKKAN — catatan gabung "Assesment/Asesmen" adalah detail data referensi, bukan panduan kerja |
| app.js:2621 | User akan diminta mengganti password ini saat login pertama setelah reset. | User diminta ganti password saat login pertama setelah reset. | PENDEKKAN — fakta perilaku reset dipertahankan |
| app.js:2673 | Legenda: L = Lihat (menu tampil) &nbsp;•&nbsp; B = Buat &nbsp;•&nbsp; U = Ubah &nbsp;•&nbsp; H = Hapus &nbsp;•&nbsp; Tingkat akses: Lihat &lt; Kelola (Buat/Ubah) &lt; Penuh (termasuk Hapus). Baris Hak Akses terkunci 🔒 — hanya Admin TU, tidak bisa diberikan ke peran lain dan tidak bisa dicabut dari Admin TU. | Legenda: L = Lihat • B = Buat • U = Ubah • H = Hapus • Tingkat akses: Lihat &lt; Kelola &lt; Penuh. Baris Hak Akses terkunci — hanya Admin TU, tidak bisa diberikan ke peran lain dan tidak bisa dicabut dari Admin TU. | PENDEKKAN — buang penjelasan dalam kurung + emoji 🔒; semua fakta (legenda, hierarki, kunci) dipertahankan |
| app.js:2739 | Legenda: L = Lihat (menu tampil) &nbsp;•&nbsp; S = Submit (mengajukan/mengirim dalam alur — mis. membuat registrasi, memberi hasil Anev) &nbsp;•&nbsp; E = Edit &nbsp;•&nbsp; H = Hapus — terkunci: hapus hanya Kepala/Kasi/Admin TU (atur di matriks Hak Akses). Modul Manajemen User &amp; Hak Akses tidak bisa diberikan lewat fungsi. | Legenda: L = Lihat • S = Submit • E = Edit • H = Hapus — terkunci: hapus hanya Kepala/Kasi/Admin TU (atur di matriks Hak Akses). Modul Manajemen User &amp; Hak Akses tidak bisa diberikan lewat fungsi. | PENDEKKAN — buang contoh dalam kurung; semua fakta dipertahankan |
| app.js:2836 | Ketik nama atau no registrasi, tekan Cari, lalu pilih dari daftar (maks 10 hasil). | Pilih dari daftar (maks 10 hasil). | PENDEKKAN — "ketik… tekan Cari" sudah jelas dari kotak cari + tombol |
| app.js:3109 | Tahap ditentukan dari status Litmas dan rekomendasi: Masuk → Ditugaskan ke PK → Penelitian Berjalan → Laporan Selesai → Rekomendasi → Sidang TPP. | Tahap: Masuk → Ditugaskan → Penelitian → Laporan Selesai → Rekomendasi → Sidang TPP. | PENDEKKAN — urutan tahap dipertahankan, buang klausa pengantar |
| app.js:3125 | Penugasan PK dan perubahan deadline dicatat di timeline klien. Perubahan rekomendasi tersimpan sebagai revisi baru (living document). | Perubahan rekomendasi tersimpan sebagai revisi baru. | PENDEKKAN — pencatatan timeline sudah terlihat di UI |
| app.js:3232 | Nomor surat keluar + perihal dibaca otomatis dari halaman pertama PDF (baris "Nomor: …" dan "Perihal: …"). Bila tidak terbaca, isi manual di atas. Maks 10 MB, PDF saja. | Nomor + perihal dibaca otomatis dari PDF. Maks 10 MB, PDF saja. | PENDEKKAN — fakta (otomatis, maks 10 MB, PDF saja) dipertahankan |
| app.js:3397 | Setelah diajukan, klien masuk tahap Sidang TPP. Litmas yang sudah diajukan ke sidang aktif tidak bisa diajukan lagi. Litmas yang belum lolos Anev ditolak server (400). | Setelah diajukan, klien masuk tahap Sidang TPP. Litmas yang belum lolos Anev tidak bisa diajukan. | PENDEKKAN — hapus sebutan internal "ditolak server (400)" (aturan AGENTS.md butir 7) |
| app.js:3738 | Catatan tersimpan per pertemuan dan tampil di bawah jadwal terkait serta di timeline klien. | Catatan tampil di bawah jadwal terkait dan di timeline klien. | PENDEKKAN jadi satu klausa |
| app.js:4034 | Belum ada penutupan tercatat untuk tahun ini. Penutupan dilakukan tiap akhir tahun dan saat pergantian Kepala Bapas (berita acara). | Belum ada penutupan tahun ini. Penutupan tiap akhir tahun / pergantian Kepala Bapas. | PENDEKKAN — fakta empty-state + aturan penutupan dipertahankan |
| app.js:4277 | Menyelesaikan tugas Litmas menandai Litmas siap di-review; status Litmas tetap diubah sendiri oleh PK di modul Litmas. | DIPERBAIKI (F5a) — teks lama DIPULIHKAN utuh: Menyelesaikan tugas Litmas menandai Litmas siap di-review; status Litmas tetap diubah sendiri oleh PK di modul Litmas. | DIPERBAIKI (F5a) — klausa "menandai Litmas siap di-review" adalah panduan kerja, bukan hiasan |
| app.js:4550 | Nomor disalin dari Dokumen Penerimaan Klien (bukan dari PDF Srikandi). Penerbit dipilih dari daftar referensi — nilai baru ditambahkan Admin TU lewat Data Referensi. | Nomor disalin dari Dokumen Penerimaan Klien. Penerbit dipilih dari daftar referensi. | PENDEKKAN — buang prosedur admin ("nilai baru ditambahkan Admin TU") |
| app.js:4560 | Centang status tiap dokumen. Checklist disimpan setelah klien dibuat (langkah 2). | Checklist disimpan setelah klien dibuat (langkah 2). | PENDEKKAN — "centang status" sudah jelas dari checkbox |
| app.js:4565 | Tolak bila dokumen tidak sah / tidak lengkap — alasan tertulis wajib diisi. | Alasan tertulis wajib diisi. | PENDEKKAN — label tombol "Tolak Berkas" sudah menjelaskan kapan menolak |
| app.js:4648 | Data klien tidak diubah di sini — bila ada koreksi, ubah dari Profil 360. Lanjutkan ke langkah Penjamin. | Koreksi data klien dari Profil 360. | PENDEKKAN — buang "Lanjutkan ke langkah Penjamin" (stepper wizard sudah menunjukkan) |
| app.js:4684 | Ketik nomor pasal — tindak pidana &amp; kategori terisi otomatis dari referensi. | Tindak pidana &amp; kategori terisi otomatis dari referensi. | PENDEKKAN — sama seperti 1273 (wizard) |
| app.js:4694 | Pilih jenis program — aturan KUHP akan muncul sesuai program. | Aturan KUHP muncul sesuai program. | PENDEKKAN — sama seperti 1282 (wizard) |
| app.js:4695 | Bila NIK sudah terdaftar, Anda akan ditawari memakai klien lama dan lanjut ke Assign Layanan (langkah 4). | Bila NIK sudah terdaftar, pakai klien lama (lanjut langkah 4). | PENDEKKAN jadi satu klausa |
| app.js:4790 | Program ini tidak mewajibkan penjamin — bila tidak ada penjamin, gunakan tombol "Lewati (tidak ada penjamin)" di bawah dan isi alasan tercatat. | Bila tidak ada penjamin, gunakan tombol "Lewati" dan isi alasan. | PENDEKKAN — instruksi + alasan tercatat dipertahankan |
| app.js:4815 | Alasan ini tercatat di registrasi (penjamin_dilewati). | Alasan ini tercatat di registrasi. | PENDEKKAN — hapus nama field internal "penjamin_dilewati" (aturan AGENTS.md butir 7) |
| app.js:4866 | Program yang dikirim: ${esc(regWizProgramForJenis(jenis))} (pemetaan otomatis dari jenis layanan). Kode register (mis. PB.D / Lit.PB.An) ditampilkan di samping nama jenis — dipakai membaca nomor register lama. | Program yang dikirim: ${esc(regWizProgramForJenis(jenis))} (pemetaan otomatis dari jenis layanan). | PENDEKKAN — kode register sudah terlihat di samping nama jenis di UI |
| app.js:4899 | Satu layanan aktif per tahap — bila tahap yang dipilih sudah punya layanan aktif, Anda akan diminta konfirmasi sebelum assign layanan baru. | Satu layanan aktif per tahap — konfirmasi bila tahap sudah punya layanan aktif. | PENDEKKAN — aturan satu layanan aktif + konfirmasi dipertahankan |
| app.js:4986 | Deadline default: deadline Litmas bila ada, bila tidak +7 hari kerja dari hari ini. Kosongkan bila ingin backend menghitung deadline. | Deadline default: deadline Litmas, bila tidak +7 hari kerja dari hari ini. | PENDEKKAN — hapus sebutan internal "backend"; fakta deadline default dipertahankan |
| app.js:5022 | Tombol ▶ Mulai mencatat bukti PK sedang melaksanakan (alur masuk tahap Pelaksanaan). Upload bukti dokumen / catatan kemajuan lewat tombol 📎 Bukti di tiap tugas. Menyelesaikan tugas Litmas menandai Litmas siap di-review; status Litmas tetap diubah sendiri oleh PK di modul Litmas. | DIPERBAIKI (F5b) — teks baru: Tombol ▶ Mulai mencatat PK sedang melaksanakan; bukti lewat 📎 Bukti. Menyelesaikan tugas menandai Litmas siap di-review. | DIPERBAIKI (F5b) — tidak ada tombol/status lain di UI yang menunjukkan bahwa menyelesaikan tugas menandai Litmas siap di-review (dicek: "review" di app.js hanya langkah Review wizard registrasi); klausa ini harus tetap ada sebagai teks |
| app.js:5686 | PK yang ditunjuk menjadi penanggung jawab klien ini dan juga di kedudukan hukum terbarunya yang masih kosong. | PK penanggung jawab klien dan kedudukan hukum terbarunya yang masih kosong. | PENDEKKAN jadi satu klausa; "yang masih kosong" dipertahankan |
| app.js:5790 | Ubah field yang salah, lalu Simpan Perubahan. Data baru masuk ke tabel asli setelah tombol Terapkan ke Data ditekan. | Data baru diterapkan setelah tombol Terapkan ke Data ditekan. | PENDEKKAN — fakta dua-tahap (Simpan → Terapkan) dipertahankan; "ubah field yang salah" sudah jelas dari tombol |
| app.js:5884 | Bila memilih klien yang sudah ada, baris ini menjadi kedudukan hukum baru klien itu (program ${esc(d.jenis_program \|\| '')}, ${esc(d.tgl_mulai \|\| '-')}). Bila klien baru, nomor registrasi dibuat otomatis bila kosong. | Bila memilih klien yang sudah ada, baris ini jadi kedudukan hukum barunya. Bila klien baru, nomor registrasi dibuat otomatis bila kosong. | PENDEKKAN — buang gema program/tanggal (sudah terlihat di field baris) |
| app.js:5890 | Deadline Litmas historis tidak dihitung ulang (konsisten dengan impor v1.5). Status Litmas diambil dari data baris (${esc(d.status \|\| 'Masuk')}). | Deadline Litmas historis tidak dihitung ulang. Status diambil dari data baris (${esc(d.status \|\| 'Masuk')}). | PENDEKKAN — hapus rujukan versi internal "impor v1.5"; status dinamis dipertahankan |
| app.js:5896 | Bila Litmas tidak ditemukan, usulan dibuat dengan tanda litmas_tidak_ditemukan (seperti impor v1.5) dan klien dicari/dibuat dari data baris. | Bila Litmas tidak ditemukan, klien dicari/dibuat dari data baris. | PENDEKKAN — hapus nama flag internal "litmas_tidak_ditemukan" + rujukan "impor v1.5" |
| app.js:5900 | Sidang dengan nomor yang sama dipakai bersama; bila belum ada, dibuat baru berstatus Selesai (sidang historis). | Sidang dengan nomor yang sama dipakai bersama. | PENDEKKAN — perilaku impor sidang historis bukan panduan kerja |
| app.js:6019 | Dokumen checklist per jenis izin dibuat otomatis (surat permohonan, pernyataan klien, jaminan keluarga, rekomendasi kepatuhan; luar negeri + rekomendasi Kejaksaan, catatan bimbingan, SK Integrasi, bebas cekal Imigrasi). Lengkapi di Detail Izin sebelum Sidang TPP Bapas. | Dokumen checklist dibuat otomatis per jenis izin. Lengkapi di Detail Izin sebelum Sidang TPP. | PENDEKKAN — daftar dokumen sudah terlihat di checklist UI; tenggat Sidang TPP dipertahankan |
| app.js:6203 | Berbasis Risiko memakai klasifikasi risiko terakhir klien (intensitas mengikuti risiko). Bila klien belum punya klasifikasi risiko, buat dulu di menu Tahap &amp; Re-assessment. | Berbasis Risiko memakai klasifikasi terakhir; bila belum ada, buat di Tahap &amp; Re-assessment. | PENDEKKAN — definisi + jalan keluar bila klasifikasi belum ada dipertahankan |
| app.js:6320 | Transisi tahap wajib diawali Litmas/penilaian kembali (re-assessment) + klasifikasi risiko baru, lalu dibahas di Sidang TPP. Bila Litmas &amp; klasifikasi sudah siap, isi langsung — transisi bisa selesai dalam satu langkah; bila belum, ajukan dulu lalu lengkapi dari daftar riwayat. | DIPERBAIKI (F4) — teks baru: Transisi tahap diawali Litmas re-assessment + klasifikasi risiko baru, lalu dibahas di Sidang TPP. Bila Litmas &amp; klasifikasi sudah siap, isi langsung (satu langkah); bila belum, ajukan dulu lalu lengkapi dari daftar riwayat. | DIPERBAIKI (F4) — prosedur kondisional satu vs dua langkah adalah panduan kerja, bukan hiasan |
| app.js:6352 | Langkah 1: isi Litmas re-assessment + klasifikasi risiko baru. Langkah 2 (setelah langkah 1): pilih Sidang TPP tahap — transisi selesai dan tahap klien maju. | Langkah 1: Litmas re-assessment + klasifikasi baru. Langkah 2: pilih Sidang TPP tahap. | PENDEKKAN — dua langkah dipertahankan, buang penjelasan hasil |
| app.js:6392 | Klasifikasi disimpan sebagai riwayat (tidak menimpa klasifikasi lama). Rendah → fokus kemandirian; Sedang → pengawasan lebih intensif; Tinggi → pengawasan lebih ketat + bimbingan kepribadian intensif. | DIPERBAIKI (F2) — teks lama DIPULIHKAN utuh: Klasifikasi disimpan sebagai riwayat (tidak menimpa klasifikasi lama). Rendah → fokus kemandirian; Sedang → pengawasan lebih intensif; Tinggi → pengawasan lebih ketat + bimbingan kepribadian intensif. | DIPERBAIKI (F2) — "bimbingan kepribadian intensif" adalah definisi tingkat Tinggi yang dibutuhkan PK saat memilih di modal itu; tidak ada tempat lain di modal yang menampilkannya |
| app.js:6406 | Matriks ini dibahas di Sidang TPP — Sidang TPP yang menentukan program pengakhiran. Setelah disusun, ajukan ke TPP dari daftar matriks. | Matriks dibahas di Sidang TPP yang menentukan program pengakhiran. | PENDEKKAN — buang "ajukan ke TPP dari daftar" (tombol sudah terlihat) |
| app.js:6494 | Tugas kelompok: koordinasi pengawasan, rapat berkala, pengawasan gabungan, pertukaran data, pengumpulan info keberadaan klien berjenjang, saran pelaksanaan pengawasan, dan laporan ke Ketua Kelompok. | DIPERBAIKI (F3) — teks lama DIPULIHKAN utuh (7 tugas): Tugas kelompok: koordinasi pengawasan, rapat berkala, pengawasan gabungan, pertukaran data, pengumpulan info keberadaan klien berjenjang, saran pelaksanaan pengawasan, dan laporan ke Ketua Kelompok. | DIPERBAIKI (F3) — ini daftar definisi tugas kelompok; 3 tugas yang dibuang adalah tugas nyata, bukan pengisi |
| app.js:6577 | Nomor pemanggilan (1/2/3) dihitung otomatis dari pemanggilan sebelumnya untuk klien/pelanggaran yang sama. Maksimal 3. | Nomor pemanggilan (1/2/3) dihitung otomatis. Maksimal 3. | PENDEKKAN — fakta otomatis + maks 3 dipertahankan |
| app.js:6667 | Bila keberadaan klien tidak diketahui (pindah alamat tanpa melapor): koordinasi dengan Kepolisian untuk mengusulkan Daftar Pencarian Orang (DPO). Bila keberadaan diketahui: koordinasi pengembalian paksa ke Lapas/Rutan terdekat. | Keberadaan tidak diketahui: usulkan DPO lewat Kepolisian. Diketahui: koordinasi pengembalian paksa ke Lapas/Rutan. | PENDEKKAN — kedua cabang (DPO / pengembalian paksa) dipertahankan |
| app.js:6810 | PK After Care sedapat mungkin PK yang menangani sejak awal. Register bimbingan tambahan: daftar di atas. | PK After Care sedapat mungkin PK yang menangani sejak awal. | PENDEKKAN — "daftar di atas" sudah terlihat di UI |
| app.js:3236 | Tombol kirim aktif setelah sidang berstatus Selesai. | HAPUS | HAPUS — duplikasi title tombol kirim (aturan gerbang tetap di title yang dipendekkan) |
| app.js:5571 | Alur terbentuk otomatis dari registrasi → penjamin → layanan → surat tugas → pelaksanaan → anev → sidang TPP → finalisasi. [+ tombol Profil 360 klien] | HAPUS teks alur; tombol Profil 360 klien tetap (hanya tampil bila ada klien) | HAPUS — penjelasan alur sudah terlihat di timeline halaman ini |
## §2.7 Donut

| Lokasi | Teks lama | Teks baru / HAPUS | Alasan |
|---|---|---|---|
| app.js:215-229 (donutSVG) | 140px, stroke 20, angka tengah 26px/700, warna segmen urutan palet | 128px, stroke 13, angka tengah 22px/300 tabular, label tengah uppercase, warna keaktifan eksplisit Aktif #C9A227 / Berakhir #0B1F3A / Belum aktif #C7D2DE | Sesuai §2.7 + preview |

## Ditinjau — TETAP (tidak diubah)

Semua di bawah ini dibaca satu per satu dan diputuskan TETAP, supaya audit bisa
memastikan tidak ada teks yang terlewat atau terhapus diam-diam.

| Lokasi | Teks | Alasan tetap |
|---|---|---|
| app.js:580 | Wizard Registrasi — Penerimaan → Data Klien → Penjamin → Assign Layanan → Penunjukan PK | TETAP per tabel §3.1 |
| app.js:585 | Sidang TPP — Sidang Tim Pengamat Pemasyarakatan | TETAP per tabel §3.1 |
| app.js:587 | Alur Kasus — Timeline otomatis usulan → registrasi → surat tugas → anev → sidang TPP → finalisasi → selesai | TETAP per tabel §3.1 |
| app.js:596 | Pelanggaran & Pencabutan — Pelanggaran, pelanggar berulang & usulan pencabutan | TETAP per tabel §3.1 |
| app.js:91 | Residivis (data) — penanda lama dari data impor | TETAP — sudah ≤12 kata |
| app.js:95 | Pernah berakhir lalu aktif lagi — punya kedudukan Selesai dan Aktif | TETAP — sudah ≤12 kata |
| app.js:194 | Bebas Murni — Litmas selesai dan masa pidana sudah lewat | TETAP — sudah ≤12 kata |
| app.js:372 | title = deskripsi fungsi (dinamis) | TETAP — deskripsi, bukan pengulangan label |
| app.js:1084 | Hanya klien impor yang PK-nya masih kosong | TETAP — mendefinisikan checkbox |
| app.js:1085 | Klien aktif yang masa bimbingannya berakhir dalam 30 hari | TETAP — mendefinisikan checkbox |
| app.js:1086 | Klien aktif tanpa tanggal mulai — jadwal Wajib Lapor bulanannya belum bisa dihitung | TETAP — mendefinisikan checkbox |
| app.js:1149 | Klien ini bukan caseload Anda — Anda ditunjuk sebagai PK di Litmas-nya | TETAP — mendefinisikan lencana "via Litmas", 12 kata |
| app.js:1611 | Litmas tahun lalu (sebelum 2027) dianggap sudah selesai — status di berkas tidak diubah | TETAP — aturan turunan Litmas lalu, 12 kata |
| app.js:2490 | title = deskripsi peran (dinamis) | TETAP — deskripsi peran |
| app.js:2666 | title = nama aksi hak akses (Lihat/Buat/Ubah/Hapus) | TETAP — menjelaskan huruf L/B/U/H |
| app.js:2674 | title = deskripsi peran (dinamis) | TETAP — deskripsi peran |
| app.js:2733 | title = nama aksi fungsi + catatan hapus | TETAP — menjelaskan huruf + batasan hapus |
| app.js:2992 | Hanya Litmas yang PK-nya masih kosong | TETAP — mendefinisikan checkbox |
| app.js:2993 | Hanya Litmas yang masih berjalan | TETAP — mendefinisikan checkbox |
| app.js:2994 | Klien Litmas ini terdaftar pembimbingan atau hanya Litmas | TETAP — mendefinisikan filter |
| app.js:3083 | Litmas tahun lalu (sebelum 2027) dianggap sudah selesai — status di berkas tidak diubah | TETAP — aturan turunan Litmas lalu, 12 kata |
| app.js:3238 | Belum bisa selesai: … (dinamis, daftar syarat kurang) | TETAP — data, memberi tahu syarat yang kurang |
| app.js:5750 | title = isi lengkap alasan (sel terpotong) | TETAP — data, bukan label |
| app.js:692 | PB/CB/CMB & Asimilasi — UU 22/2022 • Pidana Pengawasan maks 36 bln & Kerja Sosial 8–240 jam — KUHP UU 1/2023. | Kutipan hukum — dipertahankan per §3.2 |
| app.js:703 | + N agenda lainnya minggu ini. (dinamis) | Data hitungan — dipertahankan |
| app.js:1176 | Dewasa N / Anak N dari N klien hasil filter saat ini (strip ringkasan) | Data filter — dipertahankan |
| app.js:1195 | Tidak ada baris yang gagal. | Empty-state impor — dipertahankan |
| app.js:1256 | Permintaan Litmas/Pendampingan: tidak dilakukan cap sidik jari (sesuai standar). | Aturan standar — dipertahankan per §3.2 (kasus bernama) |
| app.js:1264 | Isi tanggal pencatatan tiap tahapan — … SLA: Penerimaan 15 menit • Pendaftaran 20 menit • Penunjukan PK 15 menit • Pengenalan Bimbingan 15 menit. | SLA angka — dipertahankan |
| app.js:1575 | Catatan: … (dinamis, catatan klien) | Data — dipertahankan |
| app.js:1581 | Tanggal pencatatan tahapan, bukan timer. | Sudah 5 kata; memperjelas makna tanggal — dipertahankan (bila ragu, pertahankan) |
| app.js:1765 | Penolakan tercatat tertulis beserta alasannya (SE Litmas: berkas tidak lengkap ditolak tertulis paling lama 2 hari kerja sejak diterima). | Syarat penolakan tertulis + tenggat — dipertahankan per §3.2 |
| app.js:1825 | Batas lapor diri ke Bapas tujuan: maks 30 hari sejak surat penghadapan diterima. | Aturan 30 hari — dipertahankan |
| app.js:1859 | Konfirmasi penerimaan Bapas tujuan (maks 30 hari) — setelah itu pengakhiran dilakukan di Bapas asal. | Aturan 30 hari — dipertahankan |
| app.js:1901 | Bila jatuh tempo pada hari libur, pengakhiran diambil pada hari kerja berikutnya. | Aturan hari libur — dipertahankan |
| app.js:2086 | Dokumen pemenuhan data ditandatangani Kepala Bapas, diserahkan ke Bapas pemohon paling lambat 2 hari (anak) / 3 hari (dewasa) — deadline pemenuhan dihitung otomatis di atas. | Tenggat 2/3 hari — dipertahankan |
| app.js:2092 | Deadline dihitung otomatis: tgl diterima + N hari kerja (SE PAS-1736/2026). | Rujukan SE + rumus deadline — dipertahankan |
| app.js:2517 | Jabatan menentukan jenjang anev: pemeriksa harus setingkat/di atas penulis Litmas. Kosong = PK Pertama. | Aturan jenjang anev — dipertahankan |
| app.js:2581 | Peran tidak bisa diubah di sini: … (dinamis) | Penjelasan kontrol terkunci — dipertahankan |
| app.js:2588 | Jabatan menentukan jenjang anev: … Hanya bermakna bila peran = PK. | Aturan jenjang anev — dipertahankan |
| app.js:2589 | Status tidak bisa diubah menjadi Nonaktif: … / User nonaktif tidak bisa login sampai diaktifkan kembali. | Penjelasan kontrol terkunci — dipertahankan |
| app.js:2788 | Otomatis dari jabatan: … (dinamis) | Data — dipertahankan |
| app.js:3035 | Dewasa N / Anak N dari N Litmas hasil filter saat ini (strip ringkasan) | Data filter — dipertahankan |
| app.js:3238 | Belum bisa ditandai selesai — … (dinamis, daftar syarat kurang) | Data — dipertahankan |
| app.js:3942 | Usulan berstatus "Diajukan" sampai diputuskan Kepala Bapas / Kasi. Keputusan tidak mengubah status klien secara otomatis. | Aturan keputusan — dipertahankan |
| app.js:3973 | Hanya Kepala Bapas / Kasi yang dapat menyetujui atau menolak usulan. | Aturan kewenangan — dipertahankan |
| app.js:4085 | Laporan pelaksanaan registrasi Klien + Litmas disampaikan Kepala Bapas setiap bulan ke Kanwil (tembusan Kabid Bimkemas). | Aturan pelaporan bulanan — dipertahankan |
| app.js:4139 | Litmas klien terdaftar pembimbingan: N baris / N klien … • Litmas-only: … (dinamis) | Data rincian — dipertahankan |
| app.js:4140 | Aktif = terdaftar pembimbingan (SK/penetapan) dan pembimbingan berjalan. Berakhir = … Belum aktif = … | Definisi kanonis keaktifan (Laporan & Statistik) — dipertahankan |
| app.js:4158 | Definisi: Litmas dihitung sepanjang waktu per status; "selesai bulan ini" = …; sidang bulan ini = … | Definisi metrik laporan — dipertahankan |
| app.js:4159 | Laporan pelaksanaan registrasi Klien + Litmas disampaikan Kepala Bapas setiap bulan ke Kanwil (tembusan Kabid Bimkemas). | Aturan pelaporan bulanan (cabang fallback) — dipertahankan |
| app.js:4311 | N registrasi aktif • N selesai • N ditolak (dinamis) | Data hitungan — dipertahankan |
| app.js:4434 | Penolakan dicatat tertulis beserta alasannya (SE Litmas: berkas tidak lengkap ditolak tertulis paling lama 2 hari kerja sejak diterima). | Syarat penolakan tertulis + tenggat — dipertahankan |
| app.js:4557 | <p class="hint" id="wPenyerahanInfo"></p> — diisi JS (regWizPenyerahanInfo): "WAJIB sidik jari & foto…" / "Tidak cap sidik jari (sesuai standar)." | Teks aturan dinamis dari JS — tidak diubah |
| app.js:4670 | Dicentang bila klien pernah menjalani pidana sebelumnya. | Sudah satu klausa pendek — dipertahankan |
| app.js:4858 | Pilih jenis layanan dulu. | Panduan empty-state, sudah 4 kata — dipertahankan |
| app.js:4869 | Program yang dikirim: … (dinamis) | Data — dipertahankan |
| app.js:6086 | Tahap ini diputuskan pejabat berwenang (Kepala Bapas / Kasi) — dicatat atas nama Anda sebagai keputusan pejabat. | Aturan kewenangan — dipertahankan |
| app.js:6087 | SK diterbitkan Kepala Bapas. | Fakta kewenangan, sudah pendek — dipertahankan |
| app.js:6224 | Hanya bila 5 langkah sudah selesai. | Syarat tombol, sudah pendek — dipertahankan |
| app.js:6422 | Disetujui/Ditolak dicatat Kepala Bapas / Kasi atas hasil Sidang TPP. | Aturan kewenangan — dipertahankan |
| app.js:6462 | Tingkat Wilayah: unsur Kanwil Ditjenpas, … Tingkat UPT: … (daftar anggota kelompok) | Daftar anggota kelompok (data referensi kerja) — dipertahankan |
| app.js:6563 | Pemanggilan ke-1 → ke-2 → ke-3 (selama 30 hari). Bila ke-3 diabaikan: kunjungan rumah + surat keterangan pemerintah setempat → Sidang TPP → rekomendasi pencabutan sementara. | Prosedur + tenggat 30 hari + eskalasi — dipertahankan |
| app.js:6624 | PK wajib memastikan alasan ketidakpatuhan sebelum usulan pencabutan diproses (PAS-05 Bab III.C.1). Verifikasi membuka tenggat 7 hari kerja menuju Sidang TPP Bapas (muncul di Agenda). | Rujukan PAS-05 + tenggat 7 hari kerja — dipertahankan |
| app.js:6745 | Tim melakukan investigasi & verifikasi maksimal 7 hari (deadline dihitung otomatis), lalu hasilnya dibawa ke Sidang TPP Bapas. | Tenggat 7 hari — dipertahankan |
| app.js:6869 | Materi orientasi (Standar Bimbingan 2016): Hak (…) • Kewajiban (…) • Larangan (…) • Sanksi (3x ketidakpatuhan → pencabutan). | Isi materi orientasi (referensi Standar Bimbingan 2016) — dipertahankan |

## Perubahan markup terkait (bukan teks, dicatat di sini supaya lengkap)

- 4 kartu stat Beranda (`app.js:649-652`): ikon `.stat-icon` dihapus dari markup,
  class aksen `accent-green/accent-gold/accent-amber` dihapus, label diberi class
  `stat-label` (chevron `›` via CSS). Handler `onclick`/`onkeydown` TIDAK berubah.
- Kartu stat pertama: sub-caption tetap menampilkan hitungan Aktif/Berakhir/Belum
  Aktif, Bebas Murni, Aktif terverifikasi, Residivis (data) — hanya `title` panjangnya
  yang dihapus (§3.4); definisi lengkap tetap di Laporan & Statistik.
- Sub kartu "Litmas berjalan" diganti jadi "Belum terkirim ke Srikandi" (§3.4);
  hitungan deadline tetap terlihat di kartu "Litmas mendekati deadline" + Agenda.
- `donutSVG`: ukuran 140→128, stroke 20→13, angka tengah 22px/300, label tengah
  uppercase, warna keaktifan eksplisit (Aktif #C9A227 / Berakhir #0B1F3A /
  Belum aktif #C7D2DE). Label lain tetap memakai palet lama (navy dulu).
- Tombol `.danger` kini gaya lembut (latar `--red-soft`, teks `#991B1B`); 7 tombol
  konfirmasi hapus/tolak yang berdiri sendiri memakai `.danger.solid` (isi merah
  #DC2626, teks putih): confirmModal, Tolak Pendaftaran, Tolak Berkas registrasi,
  Tolak Berkas (modal), Tolak Berkas wizard, Tolak Baris (modal), Tetapkan DPO
  (modal). DIPERBAIKI putaran verifier F1a/F1b: Hapus referensi (modal) dan
  Tolak Baris (footer modal detail perbaikan) dikembalikan ke `.danger` (soft).
  Label tombol TIDAK berubah.
- PENGECUALIAN EKSPLISIT §2.1 (F1b): footer modal detail perbaikan tetap
  memakai dua tombol isi — [Simpan Perubahan primary][Terapkan ke Data gold]
  — karena keduanya aksi konsekuensial berurutan yang sudah ada sebelum v1.27
  (bukan dibuat v1.27); yang diperbaiki hanya tombol ketiga (Tolak Baris)
  agar tidak ada 3 tombol isi di kelompok itu.
- Sel aksi Daftar Klien: "Profil 360 →" diubah dari `primary sm` menjadi `ghost sm`
  supaya "Tetapkan PK" (emas) menjadi satu-satunya tombol isi di kelompok itu (§2.1).
- Kotak inline berlatar `--slate-soft` di app.js (Rincian Litmas, Dewasa vs Anak,
  pipeline, antrean registrasi) diganti ke `--canvas-soft` + radius 12px, karena
  token `--slate-soft` kini `#C7D2DE` (Stripe) — latar lama akan tampak terlalu gelap.
- Label stat pelanggaran (`app.js:3829`) diberi class `stat-keep` supaya nama klien
  tidak ikut uppercase seperti label kartu stat lainnya.
- Hint Alur Kasus (`app.js:5571`): teks alur dihapus (sudah terlihat di timeline
  halaman itu); tombol "Profil 360 klien →" tetap, hanya tampil bila ada klien.

