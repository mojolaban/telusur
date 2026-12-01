# Kerangka analisis

Dokumen ini menjawab tiga hal: apa yang dianalisis (unit analisis), bagaimana transaksi dikategorikan dari sisi
perpajakan Indonesia, dan analisis apa saja yang tersedia.
Perlakuan pajak di bawah adalah titik awal kerja, bukan pendapat hukum; setiap baris dapat diubah di Pengaturan pajak.

## 1. Unit analisis

Aplikasi selalu menampilkan satu "objek analisis" yang sedang dibuka. Ada tujuh jenis, dari yang paling kecil ke paling besar.

| Unit | Definisi | Pertanyaan utama | Pengguna utama |
|---|---|---|---|
| Alamat | Satu alamat di satu blockchain | Saldo, riwayat, siapa lawan transaksinya? | Analis |
| Gugus (wajib pajak) | Kumpulan alamat yang diduga satu pengendali, dikaitkan ke satu wajib pajak | Berapa potensi pajaknya dan dari peristiwa apa? | Pemeriksa, AR |
| Perantara | Bursa, mining pool, mixer, bridge, atau protokol | Wajarkah pemungutannya? Siapa nasabah besarnya? | Pemeriksa transaksi khusus |
| Aliran | Jalur dana dari titik A ke titik B, lintas lompatan dan blockchain | Ke mana dana ini berakhir? Di mana dicairkan? | Pemeriksa, penagihan, penyidik |
| Aset | Satu token atau kontrak | Siapa penerbit dan pemegang besarnya? | Analis, intelijen |
| Populasi | Kumpulan wajib pajak (per KPP, per bursa, per segmen) | Di mana potensi terbesar? Siapa didahulukan? | Pimpinan, CRM |
| Makro | Seluruh pasar: nilai transaksi nasional dan penerimaan pajak | Wajarkah penerimaan dibanding aktivitas pasar? | Pimpinan, perumus kebijakan |

Hubungannya: alamat digabung menjadi gugus; gugus berinteraksi dengan perantara lewat aliran; aliran membawa aset;
gugus dikumpulkan menjadi populasi. Unit utama pemeriksaan adalah **gugus yang dikaitkan ke wajib pajak**.

Empat kedalaman tampilan berlaku untuk setiap unit:

| Kedalaman | Isi | Untuk |
|---|---|---|
| Populasi | Banyak wajib pajak sekaligus, per segmen | Pimpinan |
| Ringkasan | Satu objek: potensi, indikasi utama | Kepala seksi, supervisor |
| Analisis | Peta arus, gugus, pola | Pemeriksa |
| Forensik | Transaksi, bukti, keluaran model | Analis |

## 2. Kategorisasi dari sisi perpajakan Indonesia

### 2.1 Subjek

| Kode | Subjek | Ciri on-chain |
|---|---|---|
| S1 | Orang pribadi, investor ritel | Volume kecil, lewat bursa berizin |
| S2 | Orang pribadi, pedagang aktif | Frekuensi tinggi, DEX, bursa luar negeri |
| S3 | Orang pribadi berharta besar | Saldo besar, dompet dingin, jarang bergerak |
| S4 | Badan dengan kas kripto | Pola jam kerja, pembayaran berkala |
| S5 | Pedagang aset keuangan digital (bursa) | Hot wallet, ribuan alamat deposit |
| S6 | Penambang dan validator | Payout berkala dari pool atau kontrak |
| S7 | Penerbit token atau proyek | Kontrak penerbitan, alokasi tim |
| S8 | Penyelenggara luar negeri | Bursa asing yang melayani nasabah Indonesia |
| S9 | Pihak berelasi lintas batas | Arus stablecoin berulang antar entitas grup |

### 2.2 Peristiwa

| Kode | Peristiwa | Jenis pajak (nilai awal) | Kepastian perlakuan |
|---|---|---|---|
| **A. Perdagangan** | | | |
| A1 | Jual ke rupiah lewat bursa berizin | PPh 22 final, dipungut bursa | tinggi |
| A2 | Jual atau tukar lewat bursa luar negeri | PPh 22 final, dipungut atau setor sendiri | tinggi |
| A3 | Tukar kripto ke kripto di bursa | PPh 22 final atas tiap sisi | tinggi |
| A4 | Tukar di DEX | belum pasti | rendah |
| A5 | Jual beli langsung (P2P, OTC) | belum pasti | rendah |
| **B. Penghasilan dari kepemilikan** | | | |
| B1 | Imbalan staking | PPh tarif Pasal 17 | sedang |
| B2 | Bunga pinjaman dan imbal hasil DeFi | PPh tarif Pasal 17 | sedang |
| B3 | Imbalan penyedia likuiditas | PPh tarif Pasal 17 | rendah |
| B4 | Airdrop | PPh tarif Pasal 17 | sedang |
| B5 | Hard fork, hadiah, rujukan | PPh tarif Pasal 17 | rendah |
| **C. Penghasilan usaha** | | | |
| C1 | Mining dan validasi | PPh tarif Pasal 17; PPN jasa verifikasi | sedang |
| C2 | Imbalan jasa bursa (biaya transaksi) | PPh badan; PPN jasa penyediaan sarana | tinggi |
| C3 | Penerbitan dan penjualan token | PPh badan | rendah |
| C4 | Penjualan dan royalti NFT | PPh; PPN | rendah |
| C5 | Pembuat pasar, arbitrase | PPh 22 final atau usaha | sedang |
| **D. Kripto sebagai alat bayar** | | | |
| D1 | Gaji atau imbalan jasa dibayar kripto | PPh 21, 23, atau 26 | sedang |
| D2 | Pembelian barang atau jasa dengan kripto | PPN atas barang atau jasanya; PPh 22 atas kriptonya | sedang |
| **E. Lintas batas dan pihak berelasi** | | | |
| E1 | Pembayaran antar entitas grup dengan stablecoin | harga transfer; PPh 26 | sedang |
| E2 | Pinjaman, royalti, jasa intragrup dalam kripto | harga transfer; PPh 23 atau 26 | sedang |
| **F. Harta** | | | |
| F1 | Saldo akhir tahun | pelaporan harta di SPT | tinggi |
| F2 | Hibah dan warisan | bergantung hubungan para pihak | sedang |
| F3 | Kehilangan atau peretasan | pengurang atau bukan, per kasus | rendah |
| **G. Netral** | | | |
| G1 | Transfer antar dompet sendiri | bukan objek | tinggi (bila kepemilikan terbukti) |
| G2 | Bridge, wrap, unwrap | bukan pengalihan | sedang |
| G3 | Setor dan tarik jaminan | bukan objek | sedang |
| **H. Kewajiban pemungut** | | | |
| H1 | Bursa berizin memungut PPh 22 | uji kewajaran pemungutan | tinggi |
| H2 | Penyelenggara luar negeri yang ditunjuk | uji kewajaran pemungutan | sedang |

### 2.3 Proses bisnis DJP

| Proses | Unit yang dipakai | Keluaran |
|---|---|---|
| Pengawasan | Populasi, gugus | Daftar prioritas, bahan SP2DK |
| Pemeriksaan | Gugus, perantara, aliran | Kertas kerja dengan jejak bukti |
| Pemeriksaan transaksi khusus | Perantara, aliran pihak berelasi | Uji kewajaran, peta arus intragrup |
| Penagihan | Aliran, alamat | Lokasi aset untuk sita atau blokir |
| Penegakan hukum | Aliran, alamat | Kronologi dan bukti digital |
| Intelijen | Aset, populasi | Profil segmen dan tren |
| Pencocokan CARF | Gugus, perantara | Selisih antara laporan bursa dan on-chain |

## 3. Katalog analisis

Kolom Tahap: **P** = masuk prototipe dua hari; **L** = lanjutan.

### 3.1 Identitas dan atribusi

| # | Analisis | Unit | Metode | Tahap |
|---|---|---|---|---|
| 1 | Label entitas | alamat | TagPacks, daftar OJK, daftar sanksi | P |
| 2 | Agregasi setoran ke satu akun bursa | gugus, perantara | pengelompokan per alamat deposit | P |
| 3 | Input bersama | alamat ke gugus | common-input-ownership (Bitcoin) | P |
| 4 | Alamat kembalian | alamat ke gugus | heuristik change | L |
| 5 | Alamat sama lintas chain EVM | alamat ke gugus | kecocokan alamat | P |
| 6 | Sumber dana pertama | alamat ke gugus | transaksi pendanaan awal | P |
| 7 | Pemecahan gugus yang terlalu besar | gugus | buang alamat layanan dan CoinJoin, potong di simpul berlabel | P |
| 8 | Penggabungan dan pembatalan manual | gugus | keputusan analis, tercatat di log | L |
| 9 | Skor Nexus Indonesia | gugus | sinyal berbobot | P |
| 10 | Sidik jam | gugus | histogram jam aktif, uji pola musim panas | P |
| 11 | Kemiripan perilaku | gugus | fitur perilaku, tetangga terdekat | L |
| 12 | Deteksi nominee | populasi | banyak gugus didanai satu sumber | L |
| 13 | Pencocokan ke laporan bursa atau CARF | gugus | cocok jumlah, waktu, aset | L (butuh data DJP) |

### 3.2 Arus dana

| # | Analisis | Unit | Metode | Tahap |
|---|---|---|---|---|
| 14 | Telusur maju dan mundur | aliran | BFS dengan batas nilai dan lompatan | P |
| 15 | Jalur terpendek dan semua jalur | aliran | algoritma graf | P |
| 16 | Proporsi dana tercemar | aliran | FIFO, pro-rata (haircut), poison | L |
| 17 | Titik pencairan | aliran | simpul bursa pertama yang dicapai | P |
| 18 | Pencocokan bridge | aliran | aset, jumlah setelah biaya, jendela waktu | P (dasar) |
| 19 | Rantai kupas | aliran | pola keluaran berurutan | P |
| 20 | Fan-in dan fan-out | aliran | derajat masuk dan keluar per jendela waktu | P |
| 21 | Pecah setoran | aliran | banyak setoran serupa di bawah ambang | P |
| 22 | Bolak-balik (wash) | aliran | siklus pendek dengan nilai serupa | L |
| 23 | Kedalaman pelapisan | aliran | jumlah lompatan sebelum pencairan | P |
| 24 | Paparan mixer dan layanan berisiko | gugus | porsi arus langsung dan tidak langsung | P |

### 3.3 Nilai dan waktu

| # | Analisis | Unit | Metode | Tahap |
|---|---|---|---|---|
| 25 | Saldo historis dan akhir tahun | gugus | rekonstruksi saldo x harga penutupan | P |
| 26 | Nilai saat diterima | peristiwa | harga harian, kurs yang dapat diganti | P |
| 27 | Harga perolehan dan laba | gugus | FIFO atau rata-rata | L |
| 28 | Omzet bulanan | gugus, perantara | agregasi per bulan | P |
| 29 | Titik perubahan perilaku | gugus | deteksi change-point, mis. sekitar 1 Agustus 2025 | L |
| 30 | Dompet tidur aktif kembali | alamat | jeda aktivitas | P |

### 3.4 Peristiwa pajak

| # | Analisis | Unit | Metode | Tahap |
|---|---|---|---|---|
| 31 | Klasifikasi peristiwa A sampai G | transaksi | aturan + label lawan transaksi | P |
| 32 | Dekode DeFi | transaksi | dekode event: swap, likuiditas, pinjaman, staking | P (swap, staking), L (lainnya) |
| 33 | Deteksi airdrop | transaksi | penerimaan dari kontrak distribusi | L |
| 34 | Payout mining | transaksi | sumber berlabel pool, pola berkala | P |
| 35 | Pembayaran berkala (gaji, vendor) | aliran | jumlah tetap, interval tetap | L |
| 36 | Arus pihak berelasi | aliran | pasangan gugus yang berulang, jumlah bulat | L |
| 37 | Tiga skenario potensi | gugus, populasi | mesin aturan dari Pengaturan pajak | P |

### 3.5 Perantara

| # | Analisis | Unit | Metode | Tahap |
|---|---|---|---|---|
| 38 | Uji kewajaran pemungutan | perantara | arus nasabah x porsi jual x tarif, dibanding setoran | P |
| 39 | Nasabah besar | perantara | peringkat alamat deposit | P |
| 40 | Arus keluar ke bursa luar negeri | perantara | label tujuan | P |
| 41 | Perkiraan cadangan | perantara | saldo dompet berlabel | L |
| 42 | Perkiraan pendapatan biaya | perantara | volume x tarif biaya | L |
| 43 | Penerima payout pool | perantara | daftar alamat penerima dan nilainya | P |

### 3.6 Populasi

| # | Analisis | Unit | Metode | Tahap |
|---|---|---|---|---|
| 44 | Segmentasi | populasi | aturan dari kategori dominan; clustering | P (aturan), L (clustering) |
| 45 | Skor risiko dan peringkat | populasi | gabungan potensi, keyakinan, paparan risiko | P |
| 46 | Potensi per kategori dan per perantara | populasi | agregasi | P |
| 47 | Porsi arus di luar laporan bursa | populasi | arus on-chain dibanding arus lewat bursa berizin | P |
| 48 | Jaringan antar wajib pajak | populasi | deteksi komunitas | L |

### 3.7 Machine learning

| # | Model | Kegunaan | Tahap |
|---|---|---|---|
| 49 | Isolation Forest | transaksi ganjil | P |
| 50 | Gradient boosting | jenis entitas dari label publik | P |
| 51 | Nilai SHAP | alasan tiap prediksi | P |
| 52 | HDBSCAN | kelompok perilaku tanpa label | L |
| 53 | Embedding graf (node2vec), lalu GNN | kemiripan struktur, atribusi | L |
| 54 | Klasifikasi Nexus terlatih | negara pengendali | L (butuh data berlabel DJP) |
| 55 | Model bahasa lokal | narasi kertas kerja | L |

Setiap keluaran, dari aturan maupun model, membawa: bukti, metode, dan tingkat keyakinan.

## 4. Data nyata atau sintetis, per unit

Rincian uji sumber data ada di `DATA.md`.

| Unit | Di prototipe | Dataset demonstrasi | Di lingkungan DJP |
|---|---|---|---|
| Alamat | Data nyata | Alamat apa pun yang diketik | Sama |
| Aliran | Data nyata | Peretasan Indodax 2024 | Sama, ditambah titik awal dari kasus |
| Perantara | Data nyata untuk bursa yang alamatnya publik | Dompet Indodax | Ditambah SPT Masa pemungut dan data bursa |
| Aset | Data nyata | Stablecoin rupiah IDRX | Sama |
| Makro | Data nyata | Statistik OJK dan penerimaan DJP | Ditambah rincian per pemungut |
| Gugus (wajib pajak) | Gugus nyata, identitas sintetis | Gugus di sekitar alamat publik | Identitas dari IBK, CARF, SPT |
| Populasi | Alamat nyata, pengelompokan KPP sintetis | Pemegang IDRX | Pengelompokan dari NPWP |

## 5. Dari alamat sampai dokumen kerja

1. **Alamat** dibedah: saldo, riwayat, lawan transaksi, label.
2. **Klaster** dibentuk dari heuristik; tiap penggabungan mencatat metode dan keyakinan, dan dapat dibatalkan.
3. **Pelekatan ke wajib pajak** dicatat dengan tingkat A sampai D dan sumbernya (lihat `DATA.md` bagian 4).
4. **Unit kerja** mengikuti NPWP: KPP terdaftar, lalu Kanwil.
5. **Peristiwa pajak** diklasifikasi dan dihitung dengan aturan yang berlaku pada tanggal transaksi.
6. **Keluaran** mengikuti proses bisnis: usulan data pemicu, bahan SP2DK, kertas kerja pemeriksaan,
   daftar aset untuk penagihan, rekap potensi per KPP.
