# Skenario pemeriksaan

Setiap skenario berakhir pada indikasi potensi pajak dalam tiga skenario (rendah, tengah, tinggi).

| # | Skenario | Pertanyaan pemeriksaan | Data | Heuristik utama | Keterbatasan |
|---|---|---|---|---|---|
| A | Uji kewajaran pemungutan bursa dalam negeri | Apakah PPh 22 yang disetor wajar dibanding arus hot wallet? | alamat hot wallet berlabel, arus masuk-keluar | label, agregasi arus, perbandingan dengan volume terlapor | perdagangan internal bursa tidak tampak on-chain |
| B | Setoran ke bursa luar negeri | Alamat mana yang rutin menyetor ke bursa asing? | label deposit bursa asing | label, Skor Nexus | atribusi deposit tidak lengkap |
| C | Payout mining pool | Berapa penghasilan penambang? | alamat payout pool | label pool, pola payout berkala | pool kecil tidak berlabel |
| D | Arus stablecoin antar pihak berelasi | Adakah pembayaran lintas batas di luar jalur bank? | alamat perusahaan yang diungkapkan | graf, pola berulang, jumlah bulat | butuh titik awal dari luar blockchain |
| E | Paparan mixer dan bridge | Di mana jejak diputus atau pindah chain? | label mixer, API bridge | pencocokan jumlah dan waktu | mixer memutus jejak |
| F | Saldo akhir tahun vs SPT | Berapa harta yang tidak dilaporkan? | saldo historis, harga | rekonstruksi saldo | kepemilikan alamat harus dibuktikan |

## Skor Nexus Indonesia

Skor 0-100 per alamat atau entitas. Tujuannya memprioritaskan, bukan membuktikan.

| Sinyal | Kekuatan | Bobot awal |
|---|---|---|
| Interaksi dengan alamat bursa berizin OJK | kuat | 35 |
| Pemakaian stablecoin berdenominasi rupiah | kuat | 20 |
| Skor lawan transaksi (merambat lewat graf) | sedang | 15 |
| Interaksi dengan token atau proyek lokal | sedang | 10 |
| Jam aktif cocok UTC+7/+8/+9, tanpa pola DST | lemah | 12 |
| Aktivitas turun pada hari libur nasional | eksperimental | 8 |

Rujukan metode: IMF WP/25/141 (Reuter, 2025), Chainalysis Geography of Cryptocurrency, BIS Project Atlas.
Ketiganya tidak sampai tingkat negara per dompet; skor ini rancangan sendiri dan belum tervalidasi.
Rencana validasi: data berlabel dari KYC bursa dan CARF, di dalam lingkungan DJP.
