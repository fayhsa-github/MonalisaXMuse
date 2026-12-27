# ADR 0007 — Push, pull/restart, dan apply data masing-masing atas kata Fayhsa

- Status: Berlaku
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Paket selesai bukan berarti siap live; data live tidak boleh berubah tanpa persetujuan angka.

## Keputusan

Paket kecil teruji menunggu. Push hanya atas kata eksplisit Fayhsa; sesudahnya sekalian pull + restart kedua instance + cek versi + kabari segera, dengan nama instance/versi yang sebenarnya. Penyesuaian data: dry-run, angka dilaporkan, backup, apply sesudah Fayhsa menyetujui angka.

## Konsekuensi

Jangan mengklaim live dari kode ter-push; live = terbukti menjawab versi baru di instance itu, dan tampilan di perangkat Fayhsa yang menentukan.
