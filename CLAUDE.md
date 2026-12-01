# Aturan kerja di repo ini

1. Hanya data on-chain publik dan wajib pajak sintetis. Jangan pernah memasukkan data wajib pajak nyata.
2. Jangan menulis kunci API ke berkas apa pun. Baca dari variabel lingkungan.
3. Tarif dan dasar hukum hanya di `tax_rules.yaml`.
4. Setiap kesimpulan menyimpan: hash bukti, nama heuristik, tingkat keyakinan (tinggi, sedang, rendah).
5. Teks antarmuka berbahasa Indonesia dan memakai kata "indikasi", bukan "temuan pasti".
6. Tes wajib lolos tanpa jaringan. Respons API contoh disimpan di `tests/fixture/`.
7. Antarmuka mengikuti `web/index.html` dan `DESIGN.md`. Jangan memakai logo resmi DJP atau Kemenkeu.
8. Sebelum mengintegrasikan API, baca dokumentasi terbarunya; paket gratis sering berubah.
9. Baca `SPEC.md`, `USECASES.md`, dan `ROADMAP.md` sebelum mengerjakan tahap apa pun.
