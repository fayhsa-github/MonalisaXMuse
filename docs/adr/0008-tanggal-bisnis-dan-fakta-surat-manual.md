# ADR 0008 — Tanggal bisnis asli; fakta surat sumber tetap manual

- Status: Berlaku
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Statistik dari tanggal impor menyesatkan; tanggal 2/3 masa pidana adalah fakta surat Lapas yang tidak boleh dikarang hitungan.

## Keputusan

Statistik dan status memakai tanggal bisnis asli, tidak pernah `created_at`/tanggal impor. Tanggal 2/3 selalu manual dari surat. Yang bisa otomatis, otomatiskan; field wajib ditandai dan ditegakkan tampilan + server. Deadline tersimpan tidak dihitung ulang otomatis.

## Konsekuensi

Impor historis pasif tidak diberi kelengkapan karangan; kekosongan ditampilkan jujur.
