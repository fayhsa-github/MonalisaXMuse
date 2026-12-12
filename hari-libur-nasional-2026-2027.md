# Libur nasional & cuti bersama 2026–2027 untuk deadline Litmas Monalisa

**Status: dibangun sebagai v1.16.** File ini + `hari-libur-skb-2026-2027.json`
(51 tanggal, format siap pakai) disiapkan 6 Des 2026. Fayhsa memutuskan
12 Des 2026 19:44 WIB cuti bersama adalah hari non-kerja dan perbaikan
dibangun sebelum 18 Des 2026. Server membaca JSON saat start dan menyajikan
daftar tanggal yang sama ke browser; push tetap hanya atas persetujuan Fayhsa.

## Kenapa sekarang

Sebelum v1.16, `tambahHariKerja` hanya melewati Sabtu–Minggu. Di sekitar
Natal 2026 melesetnya lebih besar dari sekadar 1 hari:

| Litmas diterima | Jenis | Deadline sebelum v1.16 (salah) | Deadline benar |
|---|---|---|---|
| Sen, 21 Des 2026 | Dewasa (7 hari kerja) | Rab, 30 Des 2026 | **Sen, 4 Jan 2027** (24 Des cuti bersama + 25 Des Natal + 1 Jan Tahun Baru ikut dilewati) |
| Sen, 21 Des 2026 | Anak (3 hari kerja) | Kam, 24 Des 2026 — itu hari cuti bersama | **Sen, 28 Des 2026** |
| Jum, 18 Des 2026 | Dewasa (7 hari kerja) | Sel, 29 Des 2026 | **Kam, 31 Des 2026** |
| Jum, 18 Des 2026 | Anak (3 hari kerja) | Rab, 23 Des 2026 | Rab, 23 Des 2026 (tidak berubah — contoh kontrol) |

Jadi Litmas yang masuk mulai **Jumat 18 Des 2026** sudah kena dampaknya. PK bisa mengira
deadline 30 Des padahal jatuh tempo sebenarnya 4 Jan — atau sebaliknya mengira masih ada
waktu padahal deadline sudah lewat. Koreksi manual lewat `deadline` + `deadline_alasan`
tetap tersedia sementara ini.

## Sumber (terverifikasi 6 Des 2026)

- **2026:** SKB Menteri Agama No. 1497/2025, Menteri Ketenagakerjaan No. 2/2025,
  Menteri PANRB No. 5/2025, ditetapkan 19 Sep 2025 — **17 libur nasional + 8 cuti bersama**.
  Teks SKB: https://www.llg-bwi.org/regulation/515/download
- **2027:** SKB Menteri Agama No. 1205/2026, Menteri Ketenagakerjaan No. 3/2026,
  Menteri PANRB No. 2/2026, ditetapkan 15 Sep 2026 — **18 libur nasional + 8 cuti bersama**.
  Teks SKB (JDIH Kemnaker, PDF): https://jdih.kemnaker.go.id/asset/data_puu/2026skb003.pdf
  Pengumuman Kemenag: https://bimashindu.kemenag.go.id/berita-pusat/pemerintah-resmi-tetapkan-libur-nasional-dan-cuti-bersama-2027-melalui-skb-3-menteri-0ue5r

Jumlah dan hari dalam seminggu sudah dicek ulang dengan hitungan tanggal (2026: 17+8=25;
2027: 18+8=26). Daftar lengkap ada di `hari-libur-skb-2026-2027.json`.

## Keputusan dan catatan

1. **Cuti bersama dihitung sebagai hari non-kerja** untuk Bapas — dikonfirmasi
   Fayhsa 12 Des 2026 19:44 WIB.
2. **Tanggal Hijriah (Idul Fitri, Idul Adha, 1 Ramadan) mengikuti Keputusan Menteri Agama**
   (sidang isbat) dan dapat bergeser 1 hari dari SKB — tabel 2027 perlu dicek ulang
   menjelang Ramadan/Idul Fitri 1448 H.
3. Perilaku lama dipertahankan: deadline yang sudah tersimpan tidak dihitung ulang otomatis;
   hanya Litmas baru (dan yang dihitung ulang) yang memakai tabel libur — supaya riwayat
   tidak berubah diam-diam.

## Implementasi v1.16

- `tambahHariKerja` + `sisaHariKerja` melewati tanggal libur/cuti bersama;
  cermin browser memakai daftar tanggal yang sama dari server.
- Deadline tersimpan tidak dihitung ulang otomatis.
- Tahun di luar 2026–2027 hanya melewati Sabtu/Minggu sampai tabel SKB
  berikutnya ditambahkan.
- Push sebagai v1.16 hanya atas kata Fayhsa — dan pull tetap manual di komputernya.
