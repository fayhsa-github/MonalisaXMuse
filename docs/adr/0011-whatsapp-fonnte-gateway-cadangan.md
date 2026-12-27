# ADR 0011 — WhatsApp pengiriman tetap Fonnte; gateway sendiri cadangan

- Status: Berlaku (keputusan Fayhsa 25 Des 2026)
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Gateway WhatsApp buatan sendiri (Baileys) tidak resmi dan berisiko nomor dibatasi/diblokir.

## Keputusan

Pengiriman Monalisa tetap Fonnte. Gateway cadangan berjalan di PC dengan antrean 1 pesan/4 detik, maks 300/hari, nomor khusus Bapas, tanpa route publik; belum menggantikan Fonnte sampai Fayhsa mengalihkan. Token tersamar, dimasukkan Admin TU.

## Konsekuensi

Jangan mengalihkan pengiriman ke gateway atau menaikkan batas kirim tanpa kata Fayhsa.
