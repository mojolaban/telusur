# Telusur: spesifikasi teknis

Prototipe analitik blockchain untuk pemeriksaan pajak aset kripto di Indonesia.
Dibangun satu orang, tanpa anggaran. Semua komponen gratis dan open source.

## Batas mutlak

- Hanya data on-chain publik dan wajib pajak sintetis. Tidak ada data wajib pajak nyata.
- Setiap kesimpulan membawa bukti (hash), heuristik, dan tingkat keyakinan.
- Antarmuka menyebut hasil sebagai "indikasi".
- Tidak ada kunci API di repo. Kunci dibaca dari variabel lingkungan.
- Tes lolos tanpa jaringan (mode fixture).

## Arsitektur

```
sumber data -> adapter -> cache (DuckDB) -> mesin analisis -> hasil JSON -> antarmuka statis
```

| Lapisan | Pilihan | Catatan |
|---|---|---|
| Bahasa mesin | Python 3.12 | pandas, networkx, scikit-learn |
| Penyimpanan | DuckDB (satu file) | cache respons API dan tabel ternormalisasi |
| Antarmuka | HTML/JS statis | membaca `hasil/*.json`; tayang di GitHub Pages |
| Otomasi | GitHub Actions | tes, pengambilan data hidup, pembaruan label |

## Sumber data (periksa dokumentasi terbaru sebelum integrasi)

| Chain | Sumber | Kunci | Batas paket gratis |
|---|---|---|---|
| Bitcoin | mempool.space (Esplora) | tidak perlu | batas laju publik |
| Ethereum | Etherscan API V2 | `ETHERSCAN_API_KEY` | 3 panggilan/detik, 100.000/hari, chain terpilih |
| Tron (USDT) | TronGrid | `TRONGRID_API_KEY` | verifikasi saat integrasi |
| Harga historis | DeFiLlama coins API | tidak perlu | verifikasi saat integrasi |
| Kurs USD/IDR | berkas CSV yang dapat diganti | - | - |

Setiap adapter: antarmuka seragam, cache, penghormatan batas laju, mode fixture.

## Model data

`alamat`, `transaksi`, `transfer`, `entitas`, `label` (sumber, tanggal, keyakinan),
`tautan_bridge`, `peristiwa_pajak`, `wajib_pajak_sintetis`, `kasus`, `log_audit`.

## Modul

1. **Ingest**: riwayat alamat ke skema transfer seragam lintas chain.
2. **Label**: GraphSense TagPacks, daftar PAKD berizin OJK (`label/pakd_ojk.csv`), daftar sanksi, impor CSV.
3. **Klasifikasi perantara**: bursa DN, bursa LN, mining pool, mixer, bridge, DEX, kontrak staking.
4. **Analisis graf** (networkx):
   - telusur maju/mundur N hop, berhenti di alamat berlabel bursa;
   - jalur terpendek dan aliran maksimum antara dua simpul;
   - pusat graf (PageRank, betweenness) untuk menemukan simpul perantara;
   - deteksi komunitas (Louvain) sebagai kandidat gugus entitas;
   - pola: peel chain, fan-in, fan-out, bolak-balik.
5. **Clustering entitas**: common-input-ownership (Bitcoin); alamat EVM sama lintas chain; sumber pendanaan pertama. Setiap penggabungan dapat dibatalkan.
6. **Lintas chain (dasar)**: pencocokan setoran dan penerimaan bridge berdasarkan aset, jumlah, jendela waktu.
7. **Machine learning** (scikit-learn):
   - *deteksi anomali* tanpa label: Isolation Forest atas fitur perilaku alamat;
   - *klasifikasi jenis entitas*: gradient boosting dilatih pada label TagPacks (bursa, pool, mixer, layanan lain), dengan laporan presisi dan recall pada data uji;
   - *Skor Nexus tahap 2*: kerangka pelatihan disiapkan, dilatih hanya bila ada data berlabel.
   Setiap prediksi menampilkan fitur yang paling berpengaruh.
8. **Skor Nexus Indonesia (berbasis aturan)**: lihat `USECASES.md`. Bobot di `konfigurasi/nexus.yaml`.
9. **Peristiwa pajak dan mesin aturan**: klasifikasi peristiwa, hitung tiga skenario dari `tax_rules.yaml`.
10. **Saldo akhir tahun**: nilai portofolio per 31 Desember dalam IDR.
11. **Narasi kasus**:
    - bawaan: narasi dari templat, deterministik, tanpa layanan luar;
    - opsional: model bahasa lewat adapter (mati secara bawaan). Hanya menerima hasil analisis, bukan data wajib pajak. Untuk produksi: model yang dijalankan di infrastruktur DJP.
12. **Ekspor**: berkas kasus JSON, CSV, dan halaman cetak.

## Pengaturan pajak (dapat diubah pengguna)

Halaman pengaturan memuat tabel aturan dari `tax_rules.yaml`. Per baris: aktif atau tidak, jenis pajak,
peristiwa, tarif (satu angka atau tiga angka per skenario), berlaku dari, berlaku sampai, dasar hukum, status.
Mesin memilih aturan berdasarkan tanggal transaksi. Perubahan disimpan sebagai profil aturan bernama,
dan setiap berkas kasus mencatat profil yang dipakai.

## Fitur analitik lanjutan per lapis

| Fitur | Lapis | Teknik |
|---|---|---|
| Identifikasi subjek lewat agregasi setoran | Analisis, tab Gugus | setoran berulang ke alamat deposit yang sama dikelompokkan menjadi satu akun bursa |
| Penggabungan alamat menjadi satu pengendali | Analisis, tab Gugus | input bersama, alamat kembalian, alamat EVM sama, sumber dana pertama, cocok bridge |
| Sidik jam dan Skor Nexus | Analisis, tab Profil | histogram jam aktif, sinyal berbobot |
| Pola: pecah setoran, rantai kupas, pindah chain kilat, dompet tidur | Analisis, tab Pola | aturan pola graf dan deret waktu |
| Kemiripan perilaku gugus | Analisis, tab Pola | embedding fitur perilaku, tetangga terdekat ke kelompok berlabel |
| Deteksi anomali transaksi | Forensik | Isolation Forest; sebaran skor |
| Alasan per transaksi | Forensik | andil fitur (nilai SHAP) |
| Jenis lawan transaksi | Forensik | gradient boosting dilatih dari TagPacks |

## Yang sengaja tidak dibangun di prototipe

Node sendiri, indexer penuh, integrasi Coretax, manajemen pengguna. Semuanya dirancang di kajian.
