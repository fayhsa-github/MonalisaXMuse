# ADR 0003 — Satu pekerjaan, satu pintu

- Status: Berlaku
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Dua pintu untuk pekerjaan sama membuat data dobel, field perkara terisi di dua tempat, dan petugas bingung mana yang resmi.

## Keputusan

Registrasi hanya Wizard Registrasi; tambah Litmas hanya di situ (gerbang server); field perkara hanya Assign Layanan; bukti hanya Tugas Saya → Langkah Tugas; Srikandi hanya action PK di Tugas Saya; pengakhiran hanya 'Akhiri Pembimbingan'. Menu lain menampilkan.

## Konsekuensi

Permintaan 'tambah tombol X di menu Y' yang menduplikasi pintu resmi ditolak/diarahkan ke pintunya. Penyederhanaan Fayhsa: bila dua menu/form/istilah tidak bisa dijelaskan bedanya, gabung atau hapus satu.
