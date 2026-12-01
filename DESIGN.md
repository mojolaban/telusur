# Sistem desain

Acuan hidup: `web/index.html`. Versi lama ada di `web/contoh-desain.html` sebagai arsip.

## Acuan yang dipakai

| Sumber | Yang diambil |
|---|---|
| Chainalysis Reactor, Elliptic, TRM Forensics | Bentuk produk: kanvas investigasi di tengah, panel pemeriksa di kanan, kasus sebagai unit kerja, label entitas dengan tingkat keyakinan |
| Elliptic | Dasar terang abu netral; skor dan keyakinan sebagai angka berlabel, bukan warna saja |
| Cambridge Intelligence, graph visualization UX | Warna sedikit dan bermakna; aksen hitam untuk keadaan terpilih; ikon di simpul agar tidak bergantung warna; tooltip untuk rincian; legenda berlatar sama dengan kanvas; label dipotong cerdas; kombo yang bisa dibuka dan dilipat; linimasa dengan waktu tak linear; navigasi keyboard |
| Cambridge Intelligence, blockchain analysis | Tata letak berurutan untuk rantai transaksi dan tata letak jaringan untuk keterhubungan; ukuran simpul dan tebal garis mengikuti nilai; glyph cincin untuk porsi; graf dan linimasa saling terhubung; filter nilai dengan penggeser; urungkan dan ulangi; animasi halus saat tata letak berubah; ekspor gambar |

## Token

| Peran | Nilai |
|---|---|
| Kanvas | `#F4F5F7` dengan grid titik |
| Panel | `#FFFFFF`, garis `#DCDFE4` |
| Teks | `#1A1D21`, `#4F5761`, `#7F8792` |
| Terpilih | hitam `#1A1D21` |
| Bursa | `#0072B2` |
| Penampung peretasan atau risiko | `#D55E00` |
| Penerima berulang | `#B5568F` |
| Tak berlabel | `#6B7480` |

Warna entitas dari palet Okabe-Ito yang aman untuk buta warna. Setiap jenis entitas juga punya ikon.

Huruf: Schibsted Grotesk untuk antarmuka, Red Hat Mono hanya untuk alamat dan txid. Keduanya berlisensi OFL dan disimpan di `web/fonts` agar tidak bergantung jaringan.

## Struktur

| Modul | Untuk siapa | Isi |
|---|---|---|
| Ringkasan kasus | Pimpinan | Judul berisi angka, diagram arus, indikasi dengan tombol "Tunjukkan di graf", kegunaan per proses bisnis, fakta, sumber |
| Penelusuran | Pemeriksa dan analis | Graf, panel pemeriksa, linimasa |
| Transaksi | Analis | Tabel dengan saringan dan urutan; klik baris menyorot di graf |
| Pasar dan penerimaan | Pimpinan dan perumus kebijakan | Nilai transaksi OJK dan PPh 22 DJP |
| Pengaturan pajak | Semua | Tarif per jenis pajak dan masa berlaku |

## Interaksi graf

- Klik simpul atau garis: rincian di panel kanan. Klik dua kali kelompok: buka atau lipat.
- Arahkan kursor: tetangga disorot, sisanya diredupkan; tooltip berisi nilai, waktu, txid.
- Seret kanvas untuk menggeser, roda untuk memperbesar, tombol Pas untuk menyesuaikan.
- Seret di linimasa untuk membatasi waktu; garis di luar rentang diredupkan.
- `/` mencari, `Ctrl Z` mengurungkan, `Ctrl Shift Z` mengulangi, `Esc` membersihkan pilihan.

## Yang dihindari

Gradien dekoratif, bayangan tebal, label huruf kapital, teks pemanis, istilah buatan sendiri.
Istilah mengikuti DJP dan industri: alamat, kelompok alamat, penerima, transaksi, indikasi, keyakinan.
