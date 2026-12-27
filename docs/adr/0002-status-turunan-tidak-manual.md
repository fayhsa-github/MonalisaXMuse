# ADR 0002 — Status klien murni turunan, tidak pernah manual

- Status: Berlaku (dipertegas v2.19 Ditolak Sidang TPP)
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Status manual menimbulkan dua kebenaran: label di satu menu berbeda dari menu lain, dan klien ditolak TPP bisa tetap tampil Aktif dari data impor lama.

## Keputusan

Status (Aktif Bimbingan / Belum Aktif Bimbingan / Tidak Aktif / Berakhir — Arsip / Bebas Murni) dihitung satu sumber di server dari aktivitas + tanggal bisnis. Semua permukaan membaca turunan yang sama; tidak ada field status yang bisa diedit.

## Konsekuensi

Perbaikan status = perbaiki data aktivitasnya atau aturan turunannya, bukan menambal label. Test status wajib memeriksa semua permukaan terkait.
