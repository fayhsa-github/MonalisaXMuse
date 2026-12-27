# Checklist Bukti Selesai — Monalisa

Gerbang sebelum boleh bilang "beres", "selesai", atau
"live" ke Fayhsa. Centang hanya yang benar-benar sudah
dibuktikan; yang belum, tulis apa adanya di closeout.
Klaim tanpa bukti adalah cacat yang sama beratnya dengan
bug-nya — pelajaran v3.83 (dikabarkan live sebelum
restart/cek versi benar-benar dilakukan).

## Sebelum mulai

- [ ] Kata Fayhsa untuk pekerjaan ini jelas (kutipan +
  jam dicatat di spec); pekerjaan yang ditunda
  ("nanti aja dulu") tidak dibangun/ditawarkan ulang.
- [ ] Tingkat risiko ditentukan; paket berisiko spec +
  plan-nya ditulis sebelum kode diubah.
- [ ] Aturan yang tidak boleh berubah disebut (ADR,
  Glosarium, AGENTS.md) — bukan diingat-ingat saja.
- [ ] Visual baru: preview ditunjukkan, verdict Fayhsa
  diterima, yang dipasang persis yang disetujui
  (kecuali Fayhsa bilang buat langsung / mendelegasikan
  selera dengan syaratnya).
- [ ] Keputusan yang masih terbuka ditanyakan sebagai
  pilihan konkret, bukan diputuskan diam-diam.

## Selama mengerjakan

- [ ] Paket kecil, satu pekerjaan satu pintu; tidak
  melebar ke refactor massal di luar spec.
- [ ] Bug/aturan: test perilaku gagal dulu, lalu
  perbaikan membuatnya lulus.
- [ ] Cacat yang sama disapu ke permukaan sejenis:
  menu lain, mobile, tema gelap/terang, desktop/HP,
  modal/timeline sejenis — bukan hanya titik yang
  ditunjuk Fayhsa.
- [ ] Angka yang sama dihitung dari satu sumber di semua
  permukaan (Beranda, daftar, Mona, mobile, monitoring).
- [ ] Hak akses ditegakkan server-side; menyembunyikan
  tombol di UI bukan pengamanan.
- [ ] Tidak ada data klien/NIP/token/kata sandi masuk
  kode, test, dokumen paket, log, atau commit.
- [ ] Aset biner (foto/font/logo) dicatat terpisah:
  tidak ikut push teks, perintah penempatan di PC
  persis, visual belum diklaim sebelum terlihat.

## Bukti selesai lokal

- [ ] Test paket ini lulus, disebut X/Y dengan nama
  berkasnya (`tools/test-vXYZ.mjs`), di salinan uji
  terpisah — bukan database produksi.
- [ ] Regresi inti yang terkait dijalankan; kegagalan
  lama yang bukan dari paket ini disebut apa adanya,
  tidak disembunyikan dan tidak diklaim baru.
- [ ] Cek sintaks berkas yang diubah lulus.
- [ ] Menyentuh skema: uji upgrade salinan database lama
  lulus, data utuh (bukan hanya database fresh).
- [ ] Menyentuh data: dry-run + angka dilaporkan +
  backup dibuat; apply hanya sesudah Fayhsa menyetujui
  angka.
- [ ] `APP_VERSION` naik untuk rilis kode + definisi
  versi dicatat di `AGENTS-arsip-riwayat.md`; dokumen
  saja tidak menaikkan versi.
- [ ] Review dua tahap selesai untuk paket berisiko
  (lihat `REVIEW-DUA-TAHAP.md`), temuan ditindaklanjuti
  atau dicatat terbuka.
- [ ] Closeout terisi: hasil, test, yang belum
  terverifikasi, langkah berikut.

## Push dan live (gerbang terpisah)

- [ ] Push hanya atas kata eksplisit Fayhsa untuk paket
  ini; selesai lokal tidak sama dengan izin push.
- [ ] Isi push diperiksa: tidak ada `.env`, `data/*.db`,
  `uploads/*`, data klien, SQL ber-NIP.
- [ ] Sesudah push: pull kedua instance PC, restart,
  cek versi yang **menjawab** di tiap instance
  (utama 3001, migrasi 3002) — disebut nama instance +
  versinya, tidak dicampur.
- [ ] Satu cek visual persis sesudah hard refresh:
  versi/menu/angka apa yang harus terlihat Fayhsa.
- [ ] Kabar ke Fayhsa segera sesudah terbukti, membedakan
  tegas: selesai lokal ≠ ter-push ≠ live ≠ terlihat di
  perangkatnya.
- [ ] Screenshot Fayhsa adalah kebenaran perangkatnya.
  Bila beda dari kode: diagnosis folder/instance/versi/
  cache yang melayaninya dulu, jangan menjelaskan
  screenshot-nya pergi sebagai "paling cache" sebelum
  halaman live terbukti utuh.

## Kalimat yang tidak boleh dipakai tanpa bukti

- "Sudah live" — tanpa versi terbukti menjawab di
  instance itu.
- "Sudah beres" untuk visual — tanpa terlihat di
  perangkat Fayhsa atau preview yang ia setujui.
- "Test lulus" — tanpa nama berkas dan angka X/Y.
- "Aman" mutlak untuk keamanan/data — sebut batasnya
  apa adanya (mis. Access di-skip, backup = rahasia).
- "Otomatis" — tanpa menyebut siapa/apa yang
  menjalankannya, dari data apa, dan sejak kapan
  terbukti jalan.
