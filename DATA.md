# Ketersediaan data

Pertanyaan yang dijawab: data apa yang benar-benar bisa diisi ke aplikasi dengan sumber gratis,
dan data apa yang hanya bisa datang dari kewenangan DJP.

Diuji pada 1 Desember 2026. "Berhasil" berarti saya memanggil sumbernya dan menerima data nyata.

## 1. Hasil uji sumber data

| Sumber | Yang diuji | Hasil | Catatan |
|---|---|---|---|
| mempool.space (Bitcoin) | Ringkasan dan daftar transaksi alamat peretas Indodax `bc1q5uqp...dcvmf` | Berhasil, tanpa kunci | 29 transaksi; 223,46 BTC masuk dan keluar; transaksi pertama 10 September 2024 |
| TronGrid (Tron) | Transaksi alamat peretas Indodax `TBooefeY...vA1P` | Berhasil, tanpa kunci | `success: true`; kunci gratis menaikkan batas laju |
| Blockscout (Ethereum) | Alamat Indodax `0x91Dc...Dc92` | Berhasil | Saldo dan bendera transfer token ada; **tanpa label nama** |
| Etherscan (halaman web) | Alamat yang sama | Berhasil | Label publik "Indodax 3"; 102.938 transaksi; lebih dari 401 token |
| DeFiLlama (harga historis) | Harga BTC dan USDT per 31 Desember 2025 | Berhasil, tanpa kunci | Harga dalam USD; kurs ke rupiah perlu sumber terpisah |
| API publik Indodax | `/api/summaries` | Tidak bisa saya uji | Alat pengambil saya ditolak situsnya; perlu diuji dari GitHub Actions |
| CoinGecko | Data bursa Indodax | Tidak bisa saya uji | Sama seperti di atas |
| GraphSense TagPacks | Isi folder `packs/` | Tidak bisa saya baca | Lisensi MIT terkonfirmasi; cakupan bursa Indonesia **belum diketahui** |
| Etherscan API V2 | - | Belum diuji | Butuh kunci; paket gratis 3 panggilan/detik, 100.000/hari |

## 2. Apa yang publik dan apa yang tidak

| Data | Publik? | Sumber | Dipakai untuk |
|---|---|---|---|
| Semua transaksi, saldo, transfer token | Ya | API di atas | Semua unit analisis |
| Harga historis aset | Ya | DeFiLlama | Nilai rupiah saat transaksi dan akhir tahun |
| Alamat dompet bursa yang diumumkan sendiri | Sebagian | Indodax mengumumkan 4 alamat Ethereum dan menandainya di Etherscan | Unit perantara |
| Label bursa global, mixer, bridge | Sebagian | Label penjelajah blok, TagPacks, daftar sanksi | Klasifikasi lawan transaksi |
| Alamat dompet bursa Indonesia lain | Belum diketahui | Harus dicek satu per satu | Unit perantara |
| Harga dan volume perdagangan bursa | Ya, agregat | API publik bursa, CoinGecko | Uji kewajaran makro |
| Statistik industri (nilai transaksi, jumlah akun) | Ya, bulanan | Siaran OJK | Unit makro |
| Penerimaan pajak kripto | Ya, kumulatif | Siaran pers DJP | Unit makro |
| Perdagangan di dalam bursa (order book internal) | **Tidak** | Hanya bursa | - |
| Alamat deposit milik nasabah tertentu | **Tidak** | Bursa; DJP lewat permintaan IBK atau CARF | Pelekatan alamat ke wajib pajak |
| Identitas pemilik alamat | **Tidak** | Bursa (KYC), pengakuan wajib pajak, pemeriksaan | Pelekatan alamat ke wajib pajak |
| NPWP, KPP terdaftar, isi SPT | **Tidak** | Data internal DJP | Pengelompokan per unit kerja, uji harta |

Kesimpulan: lapisan blockchain bisa diisi penuh dengan data nyata. Lapisan identitas
(siapa pemilik alamat, KPP mana, apa isi SPT-nya) tidak tersedia secara publik dan di prototipe harus sintetis.
Di dalam DJP, lapisan itu diisi dari IBK, CARF, SPT, dan data bursa.

## 3. Dataset demonstrasi dengan data nyata

| # | Dataset | Unit | Titik awal yang sudah terverifikasi | Yang ditunjukkan |
|---|---|---|---|---|
| D1 | Dompet Indodax | Perantara | `0x91Dca37856240E5e1906222ec79278b16420Dc92`, `0x51836A753E344257B361519E948ffCAF5fb8d521`, `0x3C02290922a3618A4646E3BbCa65853eA45FE7C6`, `0x7b8ffA4fE43d1B476cFf9D0787FC0019Ca54e421` | Arus masuk dan keluar, lawan transaksi terbesar, arus ke bursa luar negeri, komposisi aset |
| D2 | Peretasan Indodax 2024 | Aliran | `bc1q5uqpn0ha5llrvhcvkq3nfalp8fj7qe3rydcvmf` (Bitcoin), `TBooefeY6FvGuyKfvp5yE1HmzhzvXnvA1P` (Tron) | Penelusuran lintas blockchain, titik pencairan, jejak terputus |
| D3 | Stablecoin rupiah IDRX | Aset, populasi | Kontrak `0x649a2DA7B28E0D54c13D5eFf95d3A660652742cC` (Polygon, BNB Chain), `0x18Bc5bcC660cf2B9cE3cd51a404aFe1a0cBD3C22` (Base) | Populasi alamat ber-nexus Indonesia, pemegang besar, arus ke perantara |
| D4 | Uji kewajaran makro | Makro | Nilai transaksi bulanan OJK dan penerimaan PPh 22 DJP | Perbandingan pajak semestinya dan yang terkumpul |
| D5 | Alamat bebas | Alamat | Alamat apa pun yang diketik pengguna | Profil alamat langsung dari API |

Yang tetap sintetis di demo: nama wajib pajak, NPWP, KPP, dan angka SPT. Setiap layar menandainya.

### Contoh D4 dengan angka publik

| Bulan 2026 | Nilai transaksi (OJK) | 0,21% dari nilai itu | Kenaikan PPh 22 kumulatif (DJP) |
|---|---|---|---|
| Juni | Rp 28,58 T | Rp 60,0 M | sekitar Rp 30 M (1,18 ke 1,21 T) |
| Juli dan Agustus | Rp 43,68 T | Rp 91,7 M | sekitar Rp 60 M (1,21 ke 1,27 T) |
| September | Rp 30,56 T | Rp 64,2 M | sekitar Rp 30 M (1,27 ke 1,30 T) |

Pajak yang terkumpul kira-kira separuh dari hitungan sederhana. Jangan dibaca sebagai kurang pungut:
angka DJP dibulatkan ke Rp 10 miliar, penyetoran tertinggal satu bulan, dan nilai transaksi OJK
mungkin menghitung sisi beli dan sisi jual sekaligus, sementara PPh 22 hanya atas sisi jual.
Inilah jenis pertanyaan yang layak dijawab aplikasi dengan data yang lebih rinci.

## 4. Cara alamat dilekatkan ke wajib pajak

| Tingkat | Sumber pelekatan | Ketersediaan |
|---|---|---|
| A. Terkonfirmasi | Pengakuan wajib pajak (SPT, jawaban SP2DK, berita acara); data bursa hasil IBK | Internal DJP |
| B. Kuat | Laporan CARF; alamat penarikan yang didaftarkan nasabah di bursa | Internal DJP, mulai 2027 untuk CARF |
| C. Indikasi | Heuristik gugus: alamat lain yang diduga dikendalikan pemilik alamat tingkat A atau B | Dihitung aplikasi |
| D. Publik | Pengungkapan sendiri: nama domain blockchain, media sosial, alamat donasi, laporan keuangan emiten | Publik, jarang |

Aplikasi menyimpan tingkat dan sumber pada setiap pelekatan. Prototipe hanya bisa mendemonstrasikan
tingkat C (dihitung) dan D (publik); tingkat A dan B diperagakan dengan data sintetis.

## 5. Batas paket gratis

- Riwayat alamat besar (ratusan ribu transaksi, seperti dompet bursa) tidak bisa ditarik seluruhnya dengan
  kuota gratis dalam waktu singkat. Demo memakai jendela waktu tertentu dan menyimpan hasilnya di cache.
- Label di Etherscan terlihat di halaman web, tetapi API label berbayar. Label diisi dari berkas sendiri
  (`label/`) dengan sumber tercatat.
- Penyedia API gratis sering mengubah syarat. Semua pengambilan data lewat adapter dan cache.
