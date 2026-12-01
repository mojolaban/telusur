# Ekosistem perpajakan aset kripto di Indonesia

Ringkasan untuk merancang aplikasi. Bagian bertanda (perlu konfirmasi) berasal dari pengetahuan umum,
belum saya cocokkan ke naskah peraturan atau struktur organisasi terbaru.

## 1. Pelaku

| Pelaku | Peran | Data yang dipegang |
|---|---|---|
| OJK | Pengatur dan pengawas sejak 10 Januari 2025 | Izin, statistik industri |
| Bursa aset kripto (CFX, ICEx) | Tempat pencatatan perdagangan | Data transaksi anggota |
| Lembaga kliring (KKI) dan kustodian (ICC, Tennet) | Penyelesaian dan penyimpanan | Posisi aset |
| 28 pedagang berizin (PAKD) | Melayani nasabah; pemungut PPh 22 | KYC, alamat deposit, riwayat jual beli |
| Penyelenggara luar negeri | Melayani nasabah Indonesia dari luar | KYC; sebagian akan melapor lewat CARF negara asalnya |
| Penambang | Jasa verifikasi transaksi | Alamat payout |
| Nasabah | 23,5 juta akun per September 2026 | - |
| DJP | Administrasi pajak | SPT, bukti pungut, IBK, CARF |

## 2. Aturan pajak yang berlaku

| Aturan | Isi pokok |
|---|---|
| PMK 68/2022, lalu PMK 81/2024 | Rezim lama sampai 31 Juli 2025: PPh 22 final 0,1% atau 0,2%; PPN 0,11% atau 0,22% |
| PMK 50/2025 (berlaku 1 Agustus 2025) | PPh 22 final 0,21% lewat pedagang dalam negeri, 1% lewat penyelenggara luar negeri; tanpa PPN atas aset kriptonya |
| PMK 50/2025, pemungut | Pedagang memungut, menyetor, dan melapor lewat SPT Masa PPh Unifikasi |
| PMK 50/2025, setor sendiri | Penjual lewat penyelenggara luar negeri yang belum ditunjuk menyetor sendiri 1% dan melapor lewat SPT Masa PPh Unifikasi |
| PMK 50/2025, penunjukan | Penyelenggara luar negeri ditunjuk sebagai pemungut dengan Keputusan Dirjen Pajak |
| PMK 50/2025, jasa | PPN atas jasa penyediaan sarana (biaya bursa) dan jasa verifikasi (mining); penghasilan bursa dan penambang kena tarif umum |
| PMK 108/2025 | CARF: penyedia jasa melapor mulai 2027 atas data 2026 |
| SE-9/PJ/2026 | Tata cara meminta informasi, bukti, atau keterangan (IBK) ke lembaga keuangan dan penyedia jasa aset kripto |

## 3. Alur kerja DJP yang dilayani aplikasi

```
CRM  ->  DSP3  ->  DPP (pengawasan, KPP)  ->  SP2DK  ->  LHP2DK  ->  usul pemeriksaan
                   DSPP (pemeriksaan)      ->  pemeriksaan  ->  kertas kerja  ->  SKP
                   DSPC (pencairan)        ->  penagihan    ->  sita, blokir
                   DSPPH (penegakan hukum) ->  bukti permulaan, penyidikan
```

- Daftar sasaran lain: DSPPn (penilaian), DSPT (penyuluhan), DSPE (ekstensifikasi).
- Permintaan IBK ke penyedia jasa aset kripto dilakukan untuk wajib pajak yang ada di daftar sasaran,
  dan untuk daftar prioritas pengawasan baru setelah surat perintah pengawasan terbit.
- Wajib pajak berharta besar dan tokoh publik termasuk kategori yang dapat dimintakan IBK.

Artinya aplikasi punya dua arah kerja:

1. **Dari wajib pajak ke blockchain.** Wajib pajak sudah ada di daftar sasaran; IBK atau CARF memberi alamatnya;
   aplikasi menelusuri apa yang terjadi setelah dana keluar dari bursa.
2. **Dari blockchain ke wajib pajak.** Aplikasi menemukan alamat atau gugus berisiko (mis. setoran besar ke
   bursa luar negeri dari alamat ber-nexus Indonesia); hasilnya menjadi usulan data pemicu, dan identitasnya
   diminta lewat IBK ke bursa tempat alamat itu menyetor.

## 4. Unit kerja dan kebutuhannya (perlu konfirmasi)

| Unit | Kebutuhan dari aplikasi |
|---|---|
| KPP (AR, seksi pengawasan) | Profil wajib pajak di wilayahnya, bahan SP2DK, saldo akhir tahun vs SPT |
| KPP dan Kanwil (fungsional pemeriksa) | Kertas kerja dengan jejak bukti, rekap peristiwa kena pajak |
| Kanwil (bidang data dan pengawasan potensi) | Rekap potensi per KPP, pemantauan tindak lanjut |
| Dit. Pemeriksaan, Subdit Transaksi Khusus | Uji kewajaran pemungut, arus pihak berelasi, kasus lintas wilayah |
| Dit. Data dan Informasi Perpajakan | Pencocokan CARF dan data bursa, kualitas label |
| Dit. Potensi, Kepatuhan, dan Penerimaan | Masukan ke CRM, segmentasi, estimasi potensi nasional |
| Dit. Penegakan Hukum dan Dit. Intelijen | Penelusuran aliran, kronologi, lokasi aset |
| Fungsi penagihan | Lokasi aset untuk sita |
| Dit. Perpajakan Internasional | Pertukaran informasi, CARF |

Pengelompokan wajib pajak per KPP dan Kanwil mengikuti tempat wajib pajak terdaftar. Blockchain tidak memuat
lokasi, jadi pengelompokan ini hanya mungkin setelah alamat dilekatkan ke NPWP.

## 5. Angka acuan publik

| Angka | Nilai | Sumber |
|---|---|---|
| Penerimaan pajak kripto kumulatif sampai September 2026 | Rp 2,18 triliun (PPh 22 Rp 1,30 triliun; PPN Rp 881,82 miliar) | Siaran pers DJP 31 Oktober 2026 |
| Penerimaan pajak kripto Januari sampai Agustus 2026 | Rp 268,95 miliar | DJP |
| Setoran pajak Indodax sampai awal 2026 | Rp 907,11 miliar (PPh 22 Rp 520,16 miliar) | Pernyataan Indodax, April 2026 |
| Nilai transaksi September 2026 | Rp 30,56 triliun | OJK |
| Akun konsumen September 2026 | 23,51 juta | OJK |
| Cadangan Indodax, Januari 2026 | sekitar Rp 18 triliun | Proof of Reserves di CoinMarketCap |

## 6. Istilah yang dipakai di antarmuka

Memakai istilah kerja DJP dan industri, bukan istilah ciptaan sendiri: wajib pajak, NPWP, KPP, Kanwil, AR,
pemeriksa, SP2DK, LHP2DK, KKP, DPP, DSPP, IBK, data pemicu, data penguji, potensi pajak, pemungut,
alamat dompet, klaster alamat, bursa, penelusuran, lawan transaksi.
