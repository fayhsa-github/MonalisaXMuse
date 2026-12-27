# ADR 0006 — Data klien lokal dan rahasia; tidak ikut GitHub

- Status: Berlaku
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Data klien sensitif; backup database memuat token, sehingga backup pun rahasia.

## Keputusan

SQLite lokal di PC adalah satu-satunya sumber kebenaran. `.env`, `data/*.db`, `uploads/*`, CSV/SQL data klien, dan SQL pegawai ber-NIP tidak pernah di-commit/push. Port tidak dibuka langsung ke internet; akses jauh lewat tunnel, token dimasukkan Fayhsa sendiri, tidak lewat chat. Teks pengguna tidak membocorkan detail internal selain nomor versi.

## Konsekuensi

Setiap push diperiksa daftar file-nya. Berkas sensitif hanya dikirim sesudah Fayhsa menyetujui, sebagai lampiran/lampiran kedaluwarsa dengan peringatan jangan disebar.
