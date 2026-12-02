# Telusur

Prototipe analitik blockchain untuk pemeriksaan pajak aset kripto di Indonesia. Bukan aplikasi resmi DJP.

## Telusur KKA

`web/kka/` adalah alat web untuk menyusun Kertas Kerja Analisis (KKA) Wajib Pajak dari awal sampai akhir,
mengikuti konsep format dan alur KKA (rapat 27 November 2026):

1. Penugasan tim analis (asal usulan: Dit. P2, Kanwil, atau KPP)
2. Profil WP: identitas, detail usulan, Lampiran V, Lampiran 3A/3B, kegiatan usaha
3. Kriteria: CRM Pemeriksaan dan Pengawasan, CRM Transfer Pricing, variabel lain
4. Data on-chain: register atribusi alamat, impor CSV Etherscan/Tronscan atau ambil langsung dari TronGrid/Etherscan, klaim pinjaman, kurs pajak, data SPT pembanding
5. Analisis: uji perilaku pinjaman afiliasi per unsur Pasal 13 ayat (4) PMK 172/2023, linimasa, potensi koreksi PPh Badan dan PPh Pasal 26
6. Ketertagihan, kesimpulan, dan usulan (termasuk potensi pengujian PKKU)
7. Naskah KKA: cetak atau PDF, Word (.doc), CSV indikasi
8. Persetujuan: paraf analis, persetujuan atau pengembalian atasan, mengetahui pejabat administrator, lalu baris usulan untuk DSPP kolaboratif atau RBP

Seluruh isian tinggal di peramban; tidak ada server. Simpan pekerjaan sebagai berkas `.json` dan buka lagi kapan saja.
Paraf terikat pada sidik SHA-256 isi berkas, sehingga perubahan setelah paraf terlihat. Paraf ini catatan alur kerja,
bukan tanda tangan elektronik. Tarif dibaca dari `web/kka/aturan.json`, turunan otomatis `tax_rules.yaml`.

Tayang di GitHub Pages lewat `.github/workflows/pages.yml` (Settings, Pages, Source: GitHub Actions) di `/kka/`.
Lokal: `cd web && python -m http.server`, lalu buka `http://localhost:8000/kka/`. Tes: `npm test` (Node 22, tanpa dependensi).

## Isi

- `web/index.html`: aplikasi penelusuran. Buka langsung di peramban; tidak butuh server.
- `web/kka/`: Telusur KKA (lihat di atas).
- `mesin/`: pengambilan data dan heuristik (Python).
- `data/sumber/`: data mentah yang dipakai, lengkap dengan sumbernya.
- `tests/`: tes heuristik, berjalan tanpa jaringan.
- Dokumen: `SPEC.md`, `ANALISIS.md`, `DATA.md`, `EKOSISTEM.md`, `DESIGN.md`, `ROADMAP.md`, `KAJIAN/`.

## Kasus data nyata

Peretasan dompet Indodax, September 2024: 29 transaksi Bitcoin publik dari alamat penampung
`bc1q5uqpn0ha5llrvhcvkq3nfalp8fj7qe3rydcvmf`. Mesin menemukan:

- 25,01 BTC masuk dalam transaksi bernilai bulat; 25,00 BTC di antaranya dari kelompok 13 alamat yang diduga dompet Indodax.
- Rantai kupas 16 transaksi pada 25 Oktober 2024 yang menyebar dana ke 10 alamat.
- 2 alamat menerima 4 kali masing-masing, indikasi alamat deposit satu akun di sebuah layanan.

## Menjalankan

```
pip install requests pyyaml pytest
python -m pytest                 # tes, tanpa jaringan
python -m mesin.bangun           # bangun web/data/kasus.js dari data/sumber
python -m mesin.bangun --ambil   # ambil ulang dari mempool.space lebih dulu
```

Lalu buka `web/index.html`.

## Batas

Hanya data on-chain publik dan wajib pajak sintetis. Label entitas adalah indikasi dengan tingkat keyakinan,
bukan kesimpulan hukum.
