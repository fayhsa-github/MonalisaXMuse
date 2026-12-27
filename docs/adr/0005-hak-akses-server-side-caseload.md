# ADR 0005 — Hak akses ditegakkan server, PK hanya caseload-nya

- Status: Berlaku
- Sumber: `AGENTS.md` (aturan hidup) + `AGENTS-arsip-riwayat.md` (riwayat versi)

## Konteks

Menyembunyikan menu di layar tidak melindungi data klien; alamat per menu dan Back/Forward tidak boleh membuka akun peran lain ('jangan sampe pk bisa buka akun admin').

## Keputusan

Setiap route memeriksa peran server-side; PK disaring caseload-nya di query. Matriks Hak Akses hanya diubah ADMIN_TU. Kepala baca-saja kecuali reset 2FA Admin TU. Session idle 30 menit, cookie 12 jam.

## Konsekuensi

Fitur baru wajib menyebut siapa boleh dan saringan servernya; test hak akses termasuk mencoba akses peran lain secara langsung.
