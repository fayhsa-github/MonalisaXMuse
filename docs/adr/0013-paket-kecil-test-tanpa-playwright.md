# ADR 0013 — Paket kecil, test otomatis + cek cepat, tanpa Playwright

- Status: Berlaku (Playwright dihentikan Fayhsa 16 Des 2026)
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Build lama dan klaim selesai yang tidak terlihat di perangkat Fayhsa adalah gesekan berulang.

## Keputusan

Perubahan dikirim paket kecil yang bisa di-pull, bukti = test `tools/test-vXXX.mjs` di salinan uji terpisah + cek cepat, uji upgrade database lama, naikkan APP_VERSION tiap rilis. Visual baru: preview dulu, tunggu verdict, pasang persis yang disetujui. Screenshot Fayhsa adalah kebenaran perangkat.

## Konsekuensi

Jangan modernisasi massal; pecah monolit hanya sepanjang seam yang sedang disentuh paket itu.
