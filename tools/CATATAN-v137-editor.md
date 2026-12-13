# Catatan v1.37 — Uji editor Word gratis (mammoth.js + TipTap): DISKIP

Keputusan Fayhsa 13 Des 2026 08:27 WIB: editor Word di Monalisa agar PK
bisa buka + edit DOCX sprint langsung — "kalau tidak bisa atau berbayar,
editor tidak usah". Paket v1.37 menguji kandidat gratis mammoth.js
(DOCX→HTML) + TipTap (editor HTML, vendor lokal tanpa CDN) sebelum
memutuskan. Hasilnya: **tidak layak untuk sprint resmi, editor diskip.**
Monalisa tetap menyimpan link Google Docs + file DOCX; PK mengedit di
Google Docs. Tidak ada dependensi baru yang ditambahkan.

## Cara uji

DOCX contoh dibuat meniru format sprint (`format-sprint-litmas.md`):
kop di header dokumen, 2 halaman Surat Perintah (hal. WBP + hal.
Penjamin, judul tengah bergaris bawah, tabel Menimbang/Dasar/Kepada/
Untuk, blok tanda tangan kanan "Jakarta, … Kepala, … Raden Mas Kristyo
Nugroho" bergaris bawah), pemisah halaman, lalu Bukti SPD dengan tabel
berbingkai dan sel kepala gabung (colspan). File contoh 38.699 byte,
dikonversi dengan mammoth 1.13.1 (`convertToHtml`, di folder uji
sementara di luar repo — mammoth tidak masuk package.json).

## Bukti hasil konversi (HTML 3.668 karakter, 0 pesan peringatan)

| Unsur sprint | Di DOCX contoh | Hasil mammoth |
|---|---|---|
| Kop surat (header) | 5 baris kop + garis ganda | **Hilang total** (header/footer tidak dikonversi) |
| Judul "SURAT PERINTAH" | Tengah, tebal, garis bawah | Rata kiri, tebal, **garis bawah hilang** (`<u>` = 0) |
| Blok tanda tangan | Kanan, nama tebal bergaris bawah | Rata kiri, garis bawah hilang |
| Pemisah halaman | 2× (hal.1/hal.2/Bukti SPD) | **Hilang** — semua menyatu satu aliran |
| Perataan teks | Tengah/kanan di banyak tempat | Tidak ada sama sekali (`text-align`/`align` = 0) |
| Tabel (5 tabel, SPD colspan) | Berbingkai, kepala gabung | Tabel + colspan terbaca, **bingkai hilang** (tanpa gaya) |
| Huruf Times New Roman 12pt | Seluruh dokumen | Hilang (mammoth memang membuang gaya huruf) |

Yang selamat hanya isi teks + tebal + struktur tabel kasar. Itu perilaku
yang disengaja mammoth (HTML semantik bersih, bukan tiruan tampilan),
tetapi untuk Surat Perintah resmi yang dicetak dan ditandatangani Kepala,
hasilnya berantakan: tanpa kop, judul dan tanda tangan tidak pada
tempatnya, halaman menyatu.

## Kenapa TipTap tidak menyelamatkan

TipTap mengedit HTML hasil mammoth; menyimpan kembali berarti menyimpan
HTML versi edit (bukan DOCX), atau mengonversi HTML→DOCX dengan pustaka
lain yang sama-sama tidak bisa mengembalikan kop/perataan/pemisah
halaman yang sudah hilang di langkah pertama. Selain itu TipTap adalah
paket modular ESM: vendor lokal tanpa CDN menuntut bundling saat build
(mammoth browser saja 405 KB) untuk hasil yang tetap tidak layak.
Biaya dan risikonya tidak sebanding; sesuai instruksi Fayhsa, editor
diskip dan PK mengedit draft di Google Docs (link dibagikan ke email
Google PK + WhatsApp), sementara DOCX hasil generate tersimpan di
Monalisa sebagai dokumen klien.
