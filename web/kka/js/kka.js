// Penyusun naskah Kertas Kerja Analisis (KKA) Wajib Pajak.
// Mengikuti konsep format KKA (rapat 27 November 2026): I Profil WP,
// II Kriteria Penentuan WP, III Ketertagihan, IV Kesimpulan dan Usulan,
// lalu lembar tanda tangan. Murni: menghasilkan teks HTML tanpa DOM.

export const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export const rupiah = (n) =>
  n == null || n === "" || Number.isNaN(Number(n)) ? "" : "Rp" + Math.round(Number(n)).toLocaleString("id-ID");

const angkaId = (n, des = 0) =>
  n == null || n === "" ? "" : Number(n).toLocaleString("id-ID", { minimumFractionDigits: des, maximumFractionDigits: des });

const kosong = (v) => v == null || String(v).trim() === "";
const isi = (v, ganti = "belum diisi") => (kosong(v) ? `<span class="kosong">${ganti}</span>` : esc(v));
const paragraf = (v, ganti) =>
  kosong(v) ? `<p>${isi(v, ganti)}</p>` : String(v).split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`).join("");

function tabelDua(baris) {
  return `<table class="dua-kolom"><tbody>${baris.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${v}</td></tr>`).join("")}</tbody></table>`;
}

function tabel(kolom, data, { nomor = true, kosongTeks = "Tidak ada data." } = {}) {
  const kepala = (nomor ? "<th>No</th>" : "") + kolom.map((k) => `<th${k.angka ? ' class="ka"' : ""}>${esc(k.label)}</th>`).join("");
  const tubuh = data.length
    ? data.map((r, i) => `<tr>${nomor ? `<td>${i + 1}</td>` : ""}${kolom.map((k) => {
        const v = k.tampil ? k.tampil(r[k.kunci], r) : esc(r[k.kunci]);
        return `<td${k.angka ? ' class="ka"' : ""}>${v}</td>`;
      }).join("")}</tr>`).join("")
    : `<tr><td colspan="${kolom.length + (nomor ? 1 : 0)}" class="kosong">${esc(kosongTeks)}</td></tr>`;
  return `<table><thead><tr>${kepala}</tr></thead><tbody>${tubuh}</tbody></table>`;
}

const sumber = (s) => `<p class="sumber-tabel">Sumber: ${isi(s, "belum dicatat")}</p>`;

export const PERAN_TTD = [
  { kunci: "analis1", label: "Analis I", aksi: "Disusun oleh" },
  { kunci: "analis2", label: "Analis II", aksi: "Disusun oleh" },
  { kunci: "atasan", label: "Atasan Langsung", aksi: "Menyetujui" },
  { kunci: "administrator", label: "Pejabat Administrator", aksi: "Mengetahui" },
];

export function tautanTx(tx, jaringan) {
  const j = String(jaringan || "").toLowerCase();
  if (/^0x[0-9a-f]{64}$/i.test(tx)) {
    const host = { bsc: "bscscan.com", polygon: "polygonscan.com", arbitrum: "arbiscan.io", base: "basescan.org" }[j] || "etherscan.io";
    return `https://${host}/tx/${tx}`;
  }
  if (/^[0-9a-f]{64}$/i.test(tx)) return j === "bitcoin" || j === "btc" ? `https://mempool.space/tx/${tx}` : `https://tronscan.org/#/transaction/${tx}`;
  return null;
}

function bukti(daftar, jaringan) {
  if (!daftar?.length) return '<span class="kosong">tanpa hash</span>';
  return daftar.map((tx) => {
    const url = tautanTx(tx, jaringan);
    const pendek = tx.length > 20 ? `${tx.slice(0, 10)}…${tx.slice(-6)}` : tx;
    return url ? `<a class="hash" href="${esc(url)}" title="${esc(tx)}">${esc(pendek)}</a>` : `<span class="hash" title="${esc(tx)}">${esc(pendek)}</span>`;
  }).join("<br>");
}

/**
 * @param {object} b    berkas (seluruh isian)
 * @param {object} ctx  { hasil, potensi, sidik, dibuat }
 */
export function susunKka(b, ctx = {}) {
  const { hasil, potensi } = ctx;
  const p = b.profil || {};
  const id = p.identitas || {};
  const u = p.usulan || {};
  const kr = b.kriteria || {};
  const an = b.analisis || {};
  const oc = b.onchain || {};
  const jar = (oc.atribusi || []).find((a) => a.jaringan)?.jaringan || "";
  const bag = [];

  bag.push(`<header class="kop"><h1>Kertas Kerja Analisis Wajib Pajak</h1>
    <p>${isi(b.penugasan?.unit_es2, "Unit Eselon II")}</p><p>${isi(b.penugasan?.unit_es3, "Unit Eselon III")}</p>
    <p class="kecil">Nomor penugasan: ${isi(b.penugasan?.nomor)} &nbsp; Tanggal: ${isi(b.penugasan?.tanggal)} &nbsp; Asal usulan: ${isi(b.penugasan?.sumber)}</p></header>`);

  // I. PROFIL WP
  bag.push(`<h2>I. Profil WP</h2><h3>A. Identitas Wajib Pajak</h3>` + tabelDua([
    ["Nama", isi(id.nama)], ["NPWP", isi(id.npwp)], ["Alamat", isi(id.alamat)], ["KLU", isi(id.klu)],
    ["Jenis WP", isi(id.jenis_wp)], ["Grup Usaha", isi(id.grup)], ["Sektor", isi(id.sektor)],
  ]));
  bag.push(`<h3>B. Detail Usulan Pemeriksaan</h3>` + tabelDua([
    ["Tujuan", isi(u.tujuan)], ["Kriteria", isi(u.kriteria)], ["Ruang Lingkup", isi(u.ruang_lingkup)],
    ["Jenis Pajak", isi(u.jenis_pajak)], ["Masa/Tahun Pajak Awal", isi(u.masa_awal)], ["Masa/Tahun Pajak Akhir", isi(u.masa_akhir)],
    ["Pemenuhan Pemeriksaan Komprehensif", isi(u.komprehensif)],
  ]));
  bag.push(`<h3>C. Penanggung Pajak (Lampiran V SPT)</h3><h4>1. Daftar Pengurus</h4>` +
    tabel([{ kunci: "nama", label: "Nama" }, { kunci: "npwp", label: "NPWP" }, { kunci: "alamat", label: "Alamat" }, { kunci: "keterangan", label: "Keterangan" }], p.pengurus || []) +
    sumber(p.sumber_pengurus) +
    `<h4>2. Daftar Pemegang Saham</h4>` +
    tabel([{ kunci: "nama", label: "Nama" }, { kunci: "npwp", label: "NPWP" }, { kunci: "alamat", label: "Alamat" },
      { kunci: "modal", label: "Jumlah Modal Disetor (Rp)", angka: true, tampil: (v) => angkaId(v) },
      { kunci: "persen", label: "% Saham", angka: true, tampil: (v) => (kosong(v) ? "" : angkaId(v, 2) + "%") }], p.pemegang_saham || []) +
    sumber(p.sumber_saham));
  bag.push(`<h3>D. Pihak Terafiliasi (Lampiran 3A/3B SPT)</h3>` +
    tabel([{ kunci: "nama", label: "Nama" }, { kunci: "alamat", label: "Alamat" }, { kunci: "tin", label: "NPWP/TIN" },
      { kunci: "kegiatan", label: "Kegiatan Usaha" }, { kunci: "hubungan", label: "Bentuk Hubungan" }], p.afiliasi || []) +
    `<p class="judul-tabel">Transaksi dengan pihak afiliasi</p>` +
    tabel([{ kunci: "mitra", label: "Nama Mitra" }, { kunci: "jenis", label: "Jenis Transaksi" },
      { kunci: "nilai", label: "Nilai (Rp)", angka: true, tampil: (v) => angkaId(v) }, { kunci: "metode", label: "Metode Penerapan Harga" }], p.transaksi_afiliasi || []) +
    sumber(p.sumber_afiliasi));
  bag.push(`<h3>E. Kegiatan Usaha</h3>${paragraf(p.kegiatan_usaha)}`);

  // II. KRITERIA
  const crm = (c = {}, label, risiko) => `<p class="judul-tabel">i. Profil</p>` +
    tabel([{ kunci: "periode", label: "Periode" }, { kunci: "tahun", label: "Tahun Data" }, { kunci: "rekomendasi", label: "Rekomendasi Treatment/Proses Bisnis Relevan" }, { kunci: "risiko", label: risiko }],
      [c], { nomor: false }) +
    `<p class="judul-tabel">ii. Prediktor</p>` +
    tabel([{ kunci: "nama", label: "Prediktor" }, { kunci: "nilai", label: "Nilai Data" }], c.prediktor || []) +
    `<p class="judul-tabel">iii. Penelitian</p>${paragraf(c.penelitian)}`;
  bag.push(`<h2>II. Kriteria Penentuan WP</h2><h3>A. Penelitian Awal</h3>` +
    `<h4>1. CRM Pemeriksaan dan Pengawasan</h4>${crm(kr.crm_p2, "CRM P2", "General Risk")}` +
    `<h4>2. CRM Transfer Pricing</h4>${crm(kr.crm_tp, "CRM TP", "Specific Risk")}` +
    `<h4>3. Variabel Lainnya</h4>${paragraf(kr.variabel_lain, "tidak ada")}` +
    ringkasOnchain(oc, hasil));

  bag.push(`<h3>B. Variabel Usulan Pemeriksaan</h3>`);
  (an.jenis_pajak || []).forEach((r, i) => {
    bag.push(`<h4>${i + 1}. ${isi(r.jenis, "Jenis pajak")}</h4>
      <p class="judul-tabel">i. Indikasi Ketidakpatuhan</p>${paragraf(r.indikasi_ketidakpatuhan)}
      <p class="judul-tabel">ii. Indikasi Modus</p>${paragraf(r.modus, "tidak diisi")}
      <p class="judul-tabel">iii. Penjelasan dan Analisis</p>${paragraf(r.penjelasan)}`);
    if (hasil && /badan/i.test(r.jenis || "")) bag.push(lampiranUji(hasil, oc, jar));
  });
  bag.push(`<h4>Indikator Kualitatif</h4>${paragraf(an.kualitatif, "tidak ada")}`);

  const bobot = an.bobot || { tinggi: 1, sedang: 0.6, rendah: 0.3 };
  const rek = (an.jenis_pajak || []).map((r) => ({ ...r, tertimbang: Number(r.potensi || 0) * (bobot[r.kolektabilitas] ?? 0) }));
  const total = (k) => rek.reduce((s, r) => s + Number(r[k] || 0), 0);
  bag.push(`<h4>Rekapitulasi</h4>` +
    tabel([{ kunci: "jenis", label: "Jenis Pajak" }, { kunci: "cfm_spt", label: "cfm. SPT", angka: true, tampil: rupiah },
      { kunci: "cfm_petugas", label: "cfm. Petugas", angka: true, tampil: rupiah }, { kunci: "potensi", label: "Potensi Koreksi", angka: true, tampil: rupiah },
      { kunci: "kolektabilitas", label: "Tingkat Kolektabilitas" }, { kunci: "tertimbang", label: "Potensi × Kolektabilitas", angka: true, tampil: rupiah }], rek) +
    `<p class="kecil">Jumlah potensi koreksi ${rupiah(total("potensi"))}; setelah dibobot kolektabilitas ${rupiah(total("tertimbang"))} (bobot tinggi ${bobot.tinggi}, sedang ${bobot.sedang}, rendah ${bobot.rendah}).</p>` +
    `<p class="judul-tabel">Penjelasan potensi koreksi</p>${paragraf(an.penjelasan_potensi, "belum diisi")}` +
    (potensi ? rincianPotensi(potensi) : ""));
  bag.push(`<h3>C. Atensi Pemeriksaan Lainnya</h3>${paragraf(an.atensi_lain, "tidak ada")}`);

  // III, IV
  const kt = b.ketertagihan || {};
  bag.push(`<h2>III. Ketertagihan</h2>` + tabelDua([
    ["Status WP", isi(kt.status)], ["Tunggakan pajak", isi(kt.tunggakan)], ["Aset yang diketahui", isi(kt.aset)],
  ]) + paragraf(kt.analisis, "belum diisi"));
  const us = b.usulan || {};
  bag.push(`<h2>IV. Kesimpulan dan Usulan</h2><h3>A. Kesimpulan</h3>${paragraf(b.kesimpulan)}<h3>B. Usulan</h3>` +
    tabel([{ kunci: "npwp", label: "NPWP" }, { kunci: "nama", label: "Nama" }, { kunci: "alamat", label: "Alamat" }, { kunci: "tahun", label: "Tahun Pajak" },
      { kunci: "usulan", label: "Usulan" }, { kunci: "grup", label: "Pemeriksaan Grup" }, { kunci: "pkku", label: "Terdapat Potensi Pengujian PKKU" },
      { kunci: "es2", label: "Unit Eselon II Pengusul" }, { kunci: "es3", label: "Unit Eselon III Pengusul" }, { kunci: "up2", label: "UP2 Tujuan" }],
    [{ npwp: id.npwp, nama: id.nama, alamat: id.alamat, tahun: us.tahun, usulan: us.usulan, grup: us.grup, pkku: us.pkku, es2: b.penugasan?.unit_es2, es3: b.penugasan?.unit_es3, up2: us.up2 }],
    { nomor: true }));

  // Tanda tangan
  const tim = b.penugasan?.tim || [];
  const log = b.persetujuan?.log || [];
  bag.push(`<section class="ttd">${PERAN_TTD.map((r) => {
    const orang = tim.find((t) => t.peran === r.kunci) || {};
    const paraf = [...log].reverse().find((l) => l.peran === r.kunci && ["paraf", "setuju", "mengetahui"].includes(l.aksi));
    const sah = paraf && ctx.sidik && paraf.sidik === ctx.sidik;
    return `<div><p>${esc(r.aksi)}</p><p class="peran">${esc(r.label)}</p>
      <p class="paraf">${paraf ? (sah ? `diparaf ${esc(paraf.waktu.slice(0, 10))}` : "paraf kedaluwarsa: isi berubah setelah diparaf") : "&nbsp;"}</p>
      <p class="nama">${isi(orang.nama, "nama")}</p><p>NIP ${isi(orang.nip, "...")}</p></div>`;
  }).join("")}</section>`);

  bag.push(`<footer class="kaki"><p>Sidik isi (SHA-256): <span class="hash">${esc(ctx.sidik || "-")}</span></p>
    <p>Disusun dengan Telusur KKA pada ${esc(ctx.dibuat || "")}. Hasil olah data on-chain berstatus indikasi dan wajib dikonfirmasi dengan dokumen wajib pajak. Dokumen ini bersifat rahasia (Pasal 34 UU KUP).</p></footer>`);
  return bag.join("\n");
}

function ringkasOnchain(oc, hasil) {
  if (!hasil) return "";
  const at = oc.atribusi || [];
  const j = oc.jadwal || {};
  return `<p class="judul-tabel">Hasil olah data on-chain publik</p>
    <p>Register atribusi memuat ${at.filter((a) => a.peran === "entitas").length} alamat entitas dan ${at.filter((a) => a.peran === "grup").length} alamat grup.
    Dari ${hasil.jumlah_transfer.total} transfer yang dimuat, ${hasil.jumlah_transfer.masuk} mengalir dari grup ke entitas dan ${hasil.jumlah_transfer.keluar} dari entitas ke grup dalam aset ${esc(j.aset)}.
    Klaim pinjaman: pokok ${angkaId(j.pokok)} ${esc(j.aset)}, cair ${esc(j.tanggal_cair)}, jatuh tempo ${esc(j.jatuh_tempo)}, bunga ${angkaId(Number(j.bunga_per_tahun) * 100, 2)}% per tahun (${esc(j.sumber || "sumber belum dicatat")}).</p>` +
    tabel([{ kunci: "alamat", label: "Alamat", tampil: (v) => `<span class="hash">${esc(v)}</span>` }, { kunci: "jaringan", label: "Jaringan" }, { kunci: "peran", label: "Peran" },
      { kunci: "tingkat", label: "Tingkat atribusi" }, { kunci: "dasar", label: "Dasar atribusi" }], at);
}

function lampiranUji(hasil, oc, jar) {
  const yakin = (v) => `<span class="yakin-teks">${esc(v)}</span>`;
  return `<p class="judul-tabel">Indikasi per unsur Pasal 13 ayat (4) PMK 172/2023</p>` +
    tabel([{ kunci: "unsur", label: "Unsur" }, { kunci: "heuristik", label: "Heuristik", tampil: (v) => `<span class="hash">${esc(v)}</span>` },
      { kunci: "keyakinan", label: "Keyakinan", tampil: yakin }, { kunci: "uraian", label: "Uraian" },
      { kunci: "bukti", label: "Hash bukti", tampil: (v) => bukti(v, jar) }], hasil.indikasi) +
    `<p class="judul-tabel">Uji jadwal angsuran (${esc(oc.jadwal?.aset)})</p>` +
    tabel([{ kunci: "jenis", label: "Jenis" }, { kunci: "jatuh", label: "Jatuh tempo" }, { kunci: "jumlah", label: "Jumlah", angka: true, tampil: (v) => angkaId(v) },
      { kunci: "terbayar", label: "Terbayar", angka: true, tampil: (v) => angkaId(v) }, { kunci: "tanggal_lunas", label: "Tanggal lunas" },
      { kunci: "status", label: "Status" }, { kunci: "sumber_dana", label: "Sumber dana" }], hasil.jadwal);
}

function rincianPotensi(pt) {
  const t = pt.tarif || {};
  const catatan = [];
  if (t.pph_badan) catatan.push(`Tarif PPh Badan ${t.pph_badan.tarif * 100}% (${esc(t.pph_badan.dasar_hukum)}).`);
  if (t.pph26_bunga) catatan.push(`Tarif PPh Pasal 26 ${t.pph26_bunga.tarif * 100}% (${esc(t.pph26_bunga.dasar_hukum)}); tarif P3B dapat lebih rendah.`);
  if (pt.kurs_kosong.length) catatan.push(`Kurs pajak belum tersedia untuk ${pt.kurs_kosong.length} tanggal; nilai pada tanggal itu belum dihitung.`);
  if (!pt.dasar_rekarakterisasi.length) catatan.push("Tidak ada indikasi keyakinan tinggi pada unsur substansi utang, sehingga koreksi biaya bunga tidak diusulkan.");
  return tabel([{ kunci: "tahun", label: "Tahun" }, { kunci: "koreksi_badan_rp", label: "Koreksi biaya bunga", angka: true, tampil: rupiah },
    { kunci: "sumber_dasar_badan", label: "Dasar" }, { kunci: "potensi_badan_rp", label: "Potensi PPh Badan", angka: true, tampil: rupiah },
    { kunci: "bayar_grup_rp", label: "Bunga dibayar ke grup on-chain", angka: true, tampil: rupiah },
    { kunci: "lain_ke_grup_rp", label: "Aliran lain ke grup", angka: true, tampil: rupiah },
    { kunci: "pph26_spt_rp", label: "PPh 26 cfm. SPT", angka: true, tampil: rupiah }, { kunci: "potensi_pph26_rp", label: "Potensi PPh 26", angka: true, tampil: rupiah }],
  pt.rinci, { nomor: false, kosongTeks: "Belum ada angka: isi kurs pajak dan klaim pinjaman." }) + `<p class="kecil">${catatan.join(" ")}</p>`;
}

/** Baris usulan untuk DSPP kolaboratif atau usulan RBP (CSV). */
export function barisUsulan(b, sidik, keluaran) {
  const id = b.profil?.identitas || {};
  const us = b.usulan || {};
  const rek = b.analisis?.jenis_pajak || [];
  return {
    keluaran,
    npwp: id.npwp, nama: id.nama, alamat: id.alamat, tahun_pajak: us.tahun, usulan: us.usulan,
    pemeriksaan_grup: us.grup, potensi_pkku: us.pkku,
    jenis_pajak: rek.map((r) => r.jenis).join("; "),
    potensi_koreksi_rp: Math.round(rek.reduce((s, r) => s + Number(r.potensi || 0), 0)),
    unit_es2: b.penugasan?.unit_es2, unit_es3: b.penugasan?.unit_es3, up2_tujuan: us.up2,
    nomor_penugasan: b.penugasan?.nomor, sidik_kka: sidik,
  };
}
