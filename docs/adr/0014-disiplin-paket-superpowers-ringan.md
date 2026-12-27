# ADR 0014 — Disiplin paket Superpowers ringan

- Status: Berlaku (disetujui Fayhsa 27 Des 2026)
- Sumber: audit Superpowers pilihan nomor 1 + kata Fayhsa
  "Oke nih" 27 Des 2026 12.27 WIB

## Konteks

Keputusan dan bukti tiap paket tersebar di chat,
`AGENTS.md`, dan arsip riwayat, sehingga agen berikutnya
mudah membaca konteks lama dan klaim selesai bisa
mendahului buktinya (pelajaran v3.83). Superpowers penuh
(worktree/branch, brainstorming wajib) tidak cocok dengan
alur snapshot + persetujuan push Fayhsa dan akan
memperlambat paket kecil.

## Keputusan

Adaptasi selektif di `docs/disiplin-paket/`: satu berkas
spec/plan/closeout per paket di `docs/paket/`, checklist
bukti selesai sebelum bilang beres/live, review dua tahap
(kepatuhan spec, lalu kualitas & keamanan) wajib untuk
paket berisiko — hak akses, data/migrasi, status turunan,
angka, deadline/kalender, nomor resmi, notifikasi keluar,
AI data klien, keamanan, push/deploy. Paket ringan cukup
spec ringkas + review mandiri. Push, apply data live, dan
preview visual tetap gerbang tersendiri atas kata/verdict
Fayhsa (ADR 0007, ADR 0013).

## Konsekuensi

Selesai lokal, ter-push, live per instance, dan terlihat
di perangkat Fayhsa selalu dibedakan di closeout.
Worktree/branch finishing dan brainstorming wajib tidak
diadopsi; test/TDD runner inti (audit nomor 2) menyusul
sebagai paket tersendiri.
