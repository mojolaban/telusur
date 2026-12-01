# Sistem desain: peta arus

Acuan visual: `web/contoh-desain.html`.

## Gagasan

Aliran dana digambar seperti arus pada peta laut. Subjek di pusat, cincin kontur menandai jumlah lompatan,
entitas adalah "pulau", dan dana mengalir sebagai arus yang lebarnya sebanding dengan nilai.
Satu ruang kerja yang sama dipakai di tiga kedalaman; berpindah lapis berarti menyelam, bukan pindah halaman.

| Kedalaman | Yang tampil di atas peta |
|---|---|
| Ringkasan | lembar ringkasan di kiri; peta mengecil sebagai konteks |
| Analisis | peta penuh, pemeriksa di kanan (Profil, Gugus, Pola), garis waktu di bawah |
| Forensik | buku bukti naik dari bawah: tabel transaksi dan panel model |

Tali duga di tepi kiri menunjukkan kedalaman saat ini. Kode rujukan (`F-01`) pada setiap angka membawa
pengguna langsung ke baris buktinya di Forensik.

## Aturan tipografi

- Archivo untuk antarmuka (lebar huruf dipersempit di tabel, dilebarkan di judul); DM Mono hanya untuk hash, alamat, kode rujukan.
- Mengikuti kebiasaan peta laut: nama entitas tegak, nilai arus dana miring.

## Warna

| Peran | Siang | Malam |
|---|---|---|
| Air (latar peta) | `#E3EEF0` | `#071A24` |
| Kontur | `#A3C2CA` | `#1F4758` |
| Laut dalam (palang, subjek) | `#0C2A3B` | `#03111A` |
| Daratan (entitas) | `#F6ECC6` | `#34311C` |
| Magenta (anotasi, pilihan, risiko) | `#B4126E` | `#F272B8` |
| Hijau (bursa berizin, keyakinan tinggi) | `#1C7A5A` | `#62D3A8` |
| Jingga (bursa luar negeri, keyakinan sedang) | `#C2570C` | `#F4A75C` |

Magenta dipakai seperti pada peta laut: hanya untuk catatan dan peringatan.

## Bentuk entitas

Persegi = bursa; belah ketupat = protokol (DEX, bridge, staking); lingkaran = dompet; segitiga = risiko.

## Grafik

Peta arus radial; susunan potensi per skenario; pasang surut saldo; sidik jam 24 jam (polar);
corong agregasi setoran; sebaran skor anomali; andil fitur per transaksi.

## Gerak

- Arus bergerak terus ke arah aliran dana; kecepatannya mengikuti nilai.
- Menyelam antar lapis: peta bergeser dan berskala, lembar masuk dari tepi (0,7 detik, satu kurva).
- Garis waktu dapat diputar ulang; arus muncul sesuai bulan pertama aktif.
- Mengubah tarif di Pengaturan pajak langsung menggerakkan batang dan angka di Ringkasan.
- `prefers-reduced-motion` dihormati.

## Objek analisis dan kedalaman Populasi

- Pemilih "Objek analisis" di palang atas selalu menyebut apa yang sedang dibuka: populasi, wajib pajak (gugus), perantara, aliran, alamat, atau aset. Lihat `ANALISIS.md`.
- Baris pertama setiap lembar ringkasan mengulang jenis objek dan cakupannya.
- Kedalaman keempat, Populasi, berada di atas Ringkasan: tiap pulau satu wajib pajak, dikelompokkan menurut sumber potensi terbesarnya. Mengklik pulau berarti menyelam ke wajib pajak itu.
- Mengganti objek menggambar ulang peta dengan pusat yang baru; lembar ringkasan, pemeriksa, dan buku bukti ikut berganti.
