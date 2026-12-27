# Review Dua Tahap — Monalisa

Wajib untuk paket berisiko (hak akses, data/migrasi,
status turunan, angka, deadline/kalender, nomor resmi,
notifikasi keluar, AI data klien, keamanan, push/deploy),
dianjurkan untuk paket standar. Dua tahapnya sengaja
dipisah: tahap 1 bertanya "apakah ini yang diminta?",
tahap 2 bertanya "apakah ini dibuat dengan benar?".
Mencampurnya membuat temuan kepatuhan tenggelam oleh
komentar gaya, atau sebaliknya.

Peninjau idealnya bukan implementer. Bila hanya satu
agen yang tersedia, lakukan dua lintasan terpisah:
selesai mengerjakan, berhenti, lalu baca ulang spec +
diff dari nol seolah pekerjaan orang lain, dan nyatakan
keterbatasan itu di closeout. Review tidak menggantikan
test, dan test lulus tidak menggantikan review.

Verdict tiap tahap salah satu: **Lolos**,
**Lolos dengan catatan** (catatan tidak menghalangi,
dicatat terbuka), atau **Kembali** (perbaiki dulu,
review ulang bagian yang berubah). Temuan ditulis
dengan lokasi berkas/perilaku persisnya, bukan kesan
umum.

## Tahap 1 — Kepatuhan spec

Bahan: dokumen paket (`docs/paket/...`), kata Fayhsa,
ADR/Glosarium yang disebut di spec, diff paket.

- [ ] Semua kriteria penerimaan terbukti satu per satu,
  dengan bukti yang bisa ditunjuk (test, angka,
  tampilan), bukan "seharusnya".
- [ ] Lingkup tidak melebar: tidak ada perubahan di luar
  spec yang ikut diam-diam; lingkup keluar benar-benar
  tidak dikerjakan.
- [ ] Aturan yang tidak boleh berubah utuh: status
  turunan tidak menjadi manual, satu pintu tidak
  diduplikasi, caseload/hak akses tidak longgar,
  keputusan hukum tetap manusia.
- [ ] Istilah dan label sesuai Glosarium serta kata
  Fayhsa (mis. Aktif Bimbingan / Belum Aktif Bimbingan,
  jenjang PK lengkap, label Kasi/Kasubsi per seksi).
- [ ] Keputusan yang menunggu Fayhsa tidak diputuskan
  sepihak di dalam kode.
- [ ] Permukaan sejenis ikut konsisten: menu lain,
  mobile, gelap/terang, Beranda vs daftar vs Mona —
  angka dan labelnya sama.
- [ ] Yang belum terverifikasi diakui di closeout,
  termasuk cek visual perangkat Fayhsa yang masih
  menunggu.

## Tahap 2 — Kualitas & keamanan

Bahan: diff lengkap, test paket, berkas tetangga yang
disentuh seam yang sama.

- [ ] Test membuktikan perilaku, bukan hanya keberadaan
  string; kasus tepi yang relevan dicoba (kosong,
  batas tanggal/libur, peran yang tidak berhak, data
  lama hasil migrasi).
- [ ] Hak akses diperiksa server-side pada tiap route/
  action baru atau berubah; PK tidak bisa membuka
  caseload PK lain atau akun admin lewat alamat langsung.
- [ ] Tidak ada rahasia/data klien di kode, test, log,
  audit, pesan notifikasi, atau dokumen; token tampil
  tersamar saja.
- [ ] Kegagalan jujur: galat tidak ditelan diam-diam,
  AI lokal gagal tidak dialihkan ke penyedia lain tanpa
  keputusan, antrean/offline tidak menghilangkan kiriman
  tanpa jejak.
- [ ] Tanggal bisnis asli dipakai; fakta surat sumber
  tidak dikarang/diturunkan; nomor resmi tidak terbakar
  oleh percobaan gagal dan tidak dipakai ulang.
- [ ] Tidak ada dependensi baru tanpa persetujuan; tidak
  ada modernisasi massal; monolit hanya disentuh
  sepanjang seam paket ini.
- [ ] Performa dan beban PC wajar: payload ringan,
  hitungan/pencarian di server, tidak ada polling/
  proses baru yang membebani tanpa disebut di spec.
- [ ] Cara mundur masih masuk akal sesudah perubahan
  ini; migrasi tidak merusak database lama.

## Format catatan review di dokumen paket

```text
Review tahap 1 (kepatuhan spec): Lolos / Lolos dengan
catatan / Kembali — <temuan + tindak lanjut, atau
"tidak ada temuan">
Review tahap 2 (kualitas & keamanan): idem
Peninjau: <bukan implementer / implementer dua lintasan
terpisah>
```

Temuan "Kembali" yang sudah diperbaiki dicatat juga
perbaikannya, supaya riwayat paketnya utuh — bukan
dihapus seolah tidak pernah ada.
