# Telusur

Prototipe analitik blockchain untuk pemeriksaan pajak aset kripto di Indonesia. Bukan aplikasi resmi DJP.

## Isi

- `web/index.html`: aplikasi. Buka langsung di peramban; tidak butuh server.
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
