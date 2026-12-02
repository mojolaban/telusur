// Mesin uji perilaku pinjaman afiliasi berdenominasi aset kripto.
//
// Mencocokkan klaim pinjaman wajib pajak (jadwal dalam perjanjian atau Local
// File) dengan aliran aset di buku besar publik antara alamat entitas
// Indonesia dan alamat grupnya. Keluarannya indikasi, bukan temuan pasti.
// Setiap indikasi menyimpan hash transaksi bukti, nama heuristik, dan tingkat
// keyakinan (tinggi, sedang, rendah).
//
// Modul ini murni: tanpa DOM dan tanpa jaringan, sehingga sama hasilnya di
// peramban dan di tes Node.

export const PARAMETER_BAWAAN = Object.freeze({
  toleransiHari: 5,        // pembayaran dalam rentang ini dianggap tepat waktu
  toleransiJumlah: 0.01,   // selisih jumlah 1% masih dianggap cocok
  jendelaPutarBalik: 14,   // hari setelah pencairan
  jendelaSumberDana: 3,    // hari sebelum pembayaran
  ambangPutarBalik: 0.25,  // porsi pokok yang kembali agar keyakinan tinggi
});

const HARI = 86400000;

/** Alamat EVM dibandingkan tanpa membedakan huruf; alamat TRON/BTC apa adanya. */
const alamat = (a) => {
  const s = String(a ?? "").trim();
  return /^0x[0-9a-fA-F]{40}$/.test(s) ? s.toLowerCase() : s;
};

// Urutan unsur Pasal 13 ayat (4) PMK 172/2023 yang diuji mesin ini.
export const UNSUR = {
  substansi: "1. Sesuai substansi",
  tigaM: "3. Digunakan untuk 3M",
  pokok: "6-7. Jatuh tempo dan kewajiban pokok",
  jadwal: "8. Pembayaran terjadwal",
  dukungan: "9. Kemampuan meminjam dan dukungan implisit",
  gagalBayar: "11-12. Akibat gagal bayar dan hak tagih",
};

export function waktu(s) {
  if (s instanceof Date) return s;
  const t = String(s).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(t)) return new Date(t + "T00:00:00Z");
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(t)) return new Date(t.replace(" ", "T") + "Z");
  const d = new Date(t);
  if (Number.isNaN(d.getTime())) throw new Error(`Tanggal tidak terbaca: ${s}`);
  return d;
}

export function tanggal(d) {
  return waktu(d).toISOString().slice(0, 10);
}

/** Selisih hari kalender (UTC) antara dua tanggal; b - a. */
export function selisihHari(a, b) {
  const ta = Date.parse(tanggal(a) + "T00:00:00Z");
  const tb = Date.parse(tanggal(b) + "T00:00:00Z");
  return Math.round((tb - ta) / HARI);
}

function tambahBulan(iso, n) {
  const [y, m, d] = iso.split("-").map(Number);
  const total = m - 1 + n;
  const th = y + Math.floor(total / 12);
  const bl = ((total % 12) + 12) % 12;
  const akhir = new Date(Date.UTC(th, bl + 1, 0)).getUTCDate();
  return new Date(Date.UTC(th, bl, Math.min(d, akhir))).toISOString().slice(0, 10);
}

const fmt = (x, des = 0) =>
  Number(x).toLocaleString("id-ID", { minimumFractionDigits: des, maximumFractionDigits: des });

function indikasi(unsur, heuristik, keyakinan, uraian, bukti = []) {
  return { unsur, heuristik, keyakinan, uraian, bukti };
}

/** Siapkan data: urutkan transfer, ubah jumlah ke angka. */
export function siapkan(data) {
  const transfer = (data.transfer || [])
    .filter((t) => t && t.tx && t.waktu)
    .map((t) => ({ ...t, dari: alamat(t.dari), ke: alamat(t.ke), aset: String(t.aset).toUpperCase(), jumlah: Number(t.jumlah), _w: waktu(t.waktu) }))
    .sort((a, b) => a._w - b._w);
  return { ...data, transfer };
}

function himpunan(data, peran) {
  return new Set(
    (data.atribusi || [])
      .filter((a) => a.peran === peran && ["terkonfirmasi", "mungkin"].includes(a.tingkat))
      .map((a) => alamat(a.alamat)),
  );
}

/** Transfer dari grup ke entitas (masuk) dan dari entitas ke grup (keluar). */
export function pisahkan(data) {
  const ent = himpunan(data, "entitas");
  const grup = himpunan(data, "grup");
  const aset = String(data.jadwal.aset).toUpperCase();
  const masuk = data.transfer.filter((t) => grup.has(t.dari) && ent.has(t.ke) && t.aset === aset);
  const keluar = data.transfer.filter((t) => ent.has(t.dari) && grup.has(t.ke) && t.aset === aset);
  return { masuk, keluar };
}

export function aliranBulanan(data) {
  const { masuk, keluar } = pisahkan(data);
  const rekap = new Map();
  const ambil = (b) => {
    if (!rekap.has(b)) rekap.set(b, { bulan: b, masuk_dari_grup: 0, keluar_ke_grup: 0 });
    return rekap.get(b);
  };
  for (const t of masuk) ambil(tanggal(t._w).slice(0, 7)).masuk_dari_grup += t.jumlah;
  for (const t of keluar) ambil(tanggal(t._w).slice(0, 7)).keluar_ke_grup += t.jumlah;
  return [...rekap.values()]
    .sort((a, b) => a.bulan.localeCompare(b.bulan))
    .map((r) => ({ ...r, bersih_ke_entitas: r.masuk_dari_grup - r.keluar_ke_grup }));
}

/** Jadwal bunga periodik dan pelunasan pokok di akhir, sesuai klaim wajib pajak. */
export function jadwalAngsuran(j) {
  const perTahun = Number(j.pembayaran_per_tahun);
  if (!perTahun || 12 % perTahun) throw new Error("Pembayaran per tahun harus 1, 2, 3, 4, 6, atau 12.");
  const langkah = 12 / perTahun;
  const pokok = Number(j.pokok);
  const bunga = (pokok * Number(j.bunga_per_tahun)) / perTahun;
  const hasil = [];
  for (let n = 1; ; n++) {
    const jatuh = tambahBulan(j.tanggal_cair, langkah * n);
    if (jatuh > j.jatuh_tempo) break;
    hasil.push({ ke: n, jatuh, jenis: "bunga", jumlah: bunga });
  }
  hasil.push({ ke: hasil.length + 1, jatuh: j.jatuh_tempo, jenis: "pokok", jumlah: pokok });
  return hasil;
}

export function ujiPencairan(data, p) {
  const j = data.jadwal;
  const { masuk } = pisahkan(data);
  const pokok = Number(j.pokok);
  const cocok = masuk.filter(
    (t) => Math.abs(selisihHari(j.tanggal_cair, t._w)) <= p.toleransiHari &&
      Math.abs(t.jumlah - pokok) <= pokok * p.toleransiJumlah,
  );
  if (cocok.length) {
    const t = cocok[0];
    return {
      cair: t,
      ind: indikasi(UNSUR.substansi, "pencocokan_pencairan", "tinggi",
        `Pencairan ${fmt(t.jumlah)} ${t.aset} dari alamat grup tercatat pada ${tanggal(t._w)}, ` +
        `sesuai klaim pencairan ${j.tanggal_cair}.`, [t.tx]),
    };
  }
  return {
    cair: null,
    ind: indikasi(UNSUR.substansi, "pencocokan_pencairan", "sedang",
      `Tidak ditemukan aliran pokok sebesar ${fmt(pokok)} ${j.aset} dari alamat grup di sekitar ` +
      `${j.tanggal_cair}. Pinjaman mungkin dicairkan di luar rantai atau di dalam kustodian grup.`),
  };
}

export function ujiPutarBalik(data, cair, p) {
  if (!cair) return null;
  const { keluar } = pisahkan(data);
  const batas = cair._w.getTime() + p.jendelaPutarBalik * HARI;
  const kembali = keluar.filter((t) => t._w > cair._w && t._w.getTime() <= batas);
  const total = kembali.reduce((s, t) => s + t.jumlah, 0);
  if (total <= 0) return null;
  const porsi = total / cair.jumlah;
  return indikasi(UNSUR.tigaM, "putar_balik_pasca_pencairan",
    porsi >= p.ambangPutarBalik ? "tinggi" : "sedang",
    `${Math.round(porsi * 100)}% pokok (${fmt(total)} ${cair.aset}) kembali ke alamat grup dalam ` +
    `${selisihHari(cair._w, kembali[kembali.length - 1]._w)} hari setelah pencairan.`,
    kembali.map((t) => t.tx));
}

export function ujiPembayaran(data, cair, p, tanggalUji) {
  const j = data.jadwal;
  const { masuk, keluar } = pisahkan(data);
  const awal = (cair ? cair._w.getTime() : waktu(j.tanggal_cair).getTime()) + p.jendelaPutarBalik * HARI;
  const bayar = keluar.filter((t) => t._w.getTime() > awal);
  const sisa = jadwalAngsuran(j).map((a) => ({ ...a, terbayar: 0, lunas: null, transfer: null, bukti: [] }));
  for (const t of bayar) {
    let dana = t.jumlah;
    for (const a of sisa) {
      const kurang = a.jumlah - a.terbayar;
      if (kurang <= a.jumlah * p.toleransiJumlah || dana <= 0) continue;
      const ambil = Math.min(kurang, dana);
      a.terbayar += ambil;
      a.bukti.push(t.tx);
      dana -= ambil;
      if (a.jumlah - a.terbayar <= a.jumlah * p.toleransiJumlah) {
        a.lunas = tanggal(t._w);
        a.transfer = t;
      }
    }
  }
  const hariIni = tanggalUji || (data.transfer.length ? tanggal(data.transfer[data.transfer.length - 1]._w) : j.jatuh_tempo);
  const hasil = [];
  const ind = [];
  for (const a of sisa) {
    let status;
    if (a.jatuh > hariIni) status = "belum jatuh tempo";
    else if (!a.lunas) status = "tidak dibayar";
    else {
      const telat = selisihHari(a.jatuh, a.lunas);
      status = telat <= p.toleransiHari ? "tepat waktu" : `terlambat ${telat} hari`;
    }
    let sumber = "";
    const t = a.transfer;
    if (t) {
      const dariGrup = masuk.filter((m) => {
        const d = t._w - m._w;
        return d >= 0 && d <= p.jendelaSumberDana * HARI && m.jumlah >= 0.9 * t.jumlah;
      });
      if (dariGrup.length) {
        sumber = "didanai grup";
        ind.push(indikasi(UNSUR.jadwal, "sumber_dana_pembayaran", "tinggi",
          `Angsuran ke-${a.ke} (${a.jenis}) dibayar dengan dana yang diterima dari alamat grup ` +
          `${selisihHari(dariGrup[0]._w, t._w)} hari sebelumnya.`, [dariGrup[0].tx, t.tx]));
      }
    }
    hasil.push({
      ke: a.ke, jenis: a.jenis, jatuh: a.jatuh, jumlah: a.jumlah,
      terbayar: Math.round(a.terbayar * 100) / 100, tanggal_lunas: a.lunas || "",
      status, sumber_dana: sumber, bukti: a.bukti,
    });
  }
  const bunga = hasil.filter((h) => h.jenis === "bunga" && h.status !== "belum jatuh tempo");
  const tepat = bunga.filter((h) => h.status === "tepat waktu").length;
  const telat = bunga.filter((h) => h.status.startsWith("terlambat"));
  const nihil = bunga.filter((h) => h.status === "tidak dibayar");
  if (telat.length || nihil.length) {
    ind.push(indikasi(UNSUR.jadwal, "kepatuhan_jadwal", "tinggi",
      `Dari ${bunga.length} angsuran bunga yang jatuh tempo, ${tepat} tepat waktu, ` +
      `${telat.length} terlambat, dan ${nihil.length} tidak dibayar.`,
      [...new Set(telat.flatMap((h) => h.bukti))].sort()));
  }
  const pokok = hasil.find((h) => h.jenis === "pokok");
  if (pokok.status === "tidak dibayar" || pokok.status.startsWith("terlambat")) {
    ind.push(indikasi(UNSUR.pokok, "pelunasan_pokok", "tinggi",
      `Pokok ${fmt(pokok.jumlah)} ${j.aset} yang jatuh tempo ${pokok.jatuh} tercatat ${pokok.status}; ` +
      `terbayar ${fmt(pokok.terbayar)}.`, pokok.bukti));
  }
  return { jadwal: hasil, indikasi: ind };
}

/** Aliran masuk dari grup selain pencairan dan selain dana yang langsung dipakai membayar angsuran. */
export function ujiDanaTakTerdokumentasi(data, cair, jadwal, p) {
  const j = data.jadwal;
  const { masuk, keluar } = pisahkan(data);
  const pokok = jadwal.find((h) => h.jenis === "pokok");
  const hasil = [];
  for (const m of masuk) {
    if (cair && m.tx === cair.tx) continue;
    const dipakaiBayar = keluar.some((k) => {
      const d = k._w - m._w;
      return d >= 0 && d <= p.jendelaSumberDana * HARI && k.jumlah >= 0.9 * m.jumlah;
    });
    if (dipakaiBayar) continue;
    const tgl = tanggal(m._w);
    const gagalBayar = tgl > j.jatuh_tempo && pokok.status !== "tepat waktu";
    const stres = (data.peristiwa_pasar || []).find((s) => Math.abs(selisihHari(s.tanggal, tgl)) <= 3);
    let unsur, uraian, yakin;
    if (gagalBayar) {
      unsur = UNSUR.gagalBayar;
      uraian = `Setelah pokok gagal dilunasi, grup justru mengirim tambahan ${fmt(m.jumlah)} ${m.aset} ` +
        `pada ${tgl}. Kreditur independen lazimnya menagih, bukan menambah dana.`;
      yakin = "tinggi";
    } else if (stres) {
      unsur = UNSUR.dukungan;
      uraian = `Grup mengirim ${fmt(m.jumlah)} ${m.aset} pada ${tgl}, saat ${stres.uraian}, tanpa ` +
        "pinjaman yang dinyatakan. Ini bukti perilaku dukungan implisit grup.";
      yakin = "sedang";
    } else {
      unsur = UNSUR.substansi;
      uraian = `Aliran ${fmt(m.jumlah)} ${m.aset} dari grup pada ${tgl} tidak dijelaskan dalam jadwal ` +
        "pinjaman yang dinyatakan.";
      yakin = "sedang";
    }
    hasil.push(indikasi(unsur, "dana_grup_tak_terdokumentasi", yakin, uraian, [m.tx]));
  }
  return hasil;
}

const nomorUnsur = (i) => parseInt(i.unsur, 10);

/** Jalankan seluruh uji. Mengembalikan jadwal, aliran bulanan, dan indikasi berurut unsur. */
export function uji(dataMentah, parameter = {}) {
  const p = { ...PARAMETER_BAWAAN, ...parameter };
  const data = siapkan(dataMentah);
  if (!data.jadwal || !data.jadwal.aset) throw new Error("Klaim pinjaman belum diisi.");
  const { cair, ind } = ujiPencairan(data, p);
  const semua = [ind];
  const rb = ujiPutarBalik(data, cair, p);
  if (rb) semua.push(rb);
  const bayar = ujiPembayaran(data, cair, p, dataMentah.tanggal_uji || null);
  semua.push(...bayar.indikasi);
  semua.push(...ujiDanaTakTerdokumentasi(data, cair, bayar.jadwal, p));
  semua.sort((a, b) => nomorUnsur(a) - nomorUnsur(b));
  const { masuk, keluar } = pisahkan(data);
  return {
    parameter: p,
    pencairan: cair ? { tx: cair.tx, tanggal: tanggal(cair._w), jumlah: cair.jumlah } : null,
    jadwal: bayar.jadwal,
    aliran_bulanan: aliranBulanan(data),
    indikasi: semua,
    jumlah_transfer: { masuk: masuk.length, keluar: keluar.length, total: data.transfer.length },
    keluar_ke_grup: keluar.map((t) => ({ tx: t.tx, tanggal: tanggal(t._w), jumlah: t.jumlah, aset: t.aset })),
  };
}

// ---------------------------------------------------------------------------
// Konversi ke rupiah dan potensi koreksi

/** Kurs pajak yang berlaku pada tanggal: baris terakhir dengan mulai <= tanggal. */
export function kursPada(tabelKurs, tgl) {
  const t = tanggal(tgl);
  let pilih = null;
  for (const k of [...(tabelKurs || [])].sort((a, b) => String(a.mulai).localeCompare(String(b.mulai)))) {
    if (k.mulai && k.mulai <= t && Number(k.kurs) > 0) pilih = Number(k.kurs);
  }
  return pilih;
}

/** Ambil tarif dari aturan pajak (aturan.json, turunan tax_rules.yaml). */
export function tarif(aturan, id) {
  const a = (aturan?.aturan || []).find((x) => x.id === id);
  if (!a || typeof a.tarif !== "number") return null;
  return { tarif: a.tarif, dasar_hukum: a.dasar_hukum, jenis_pajak: a.jenis_pajak };
}

const UNSUR_REKARAKTERISASI = new Set([UNSUR.substansi, UNSUR.tigaM, UNSUR.pokok, UNSUR.dukungan, UNSUR.gagalBayar]);

/**
 * Hitung dasar potensi koreksi per tahun pajak.
 *
 * Skenario A (PPh Badan): bila ada indikasi keyakinan tinggi pada unsur yang
 * menyentuh substansi utang, biaya bunga yang dibebankan wajib pajak diuji
 * sebagai biaya yang tidak dapat dikurangkan (pinjaman direkarakterisasi
 * sebagai modal). Dasar: biaya bunga cfm. SPT bila diisi, selain itu bunga
 * akrual menurut jadwal klaim dikali kurs.
 *
 * Skenario B (PPh Pasal 26): bunga yang dibayar ke alamat grup luar negeri
 * menurut alokasi on-chain, dikali kurs, dibandingkan dengan PPh 26 cfm. SPT.
 * Aliran lain ke grup (mis. putar balik) dilaporkan terpisah untuk dinilai
 * petugas, tidak otomatis dihitung sebagai objek PPh 26.
 */
export function potensiKoreksi(dataMentah, hasil, aturan, opsi = {}) {
  const j = dataMentah.jadwal;
  const kurs = dataMentah.kurs || [];
  const kurang = [];
  const perTahun = new Map();
  const baris = (th) => {
    if (!perTahun.has(th)) perTahun.set(th, { tahun: th, bunga_akrual_rp: 0, bunga_spt_rp: null, bayar_grup_rp: 0, lain_ke_grup_rp: 0, pph26_spt_rp: null });
    return perTahun.get(th);
  };
  for (const a of jadwalAngsuran(j)) {
    if (a.jenis !== "bunga") continue;
    const k = kursPada(kurs, a.jatuh);
    if (k == null) { kurang.push(a.jatuh); continue; }
    baris(a.jatuh.slice(0, 4)).bunga_akrual_rp += a.jumlah * k;
  }
  // Bunga yang benar-benar dibayar ke grup (hasil alokasi FIFO ke angsuran bunga).
  for (const a of hasil.jadwal || []) {
    if (a.jenis !== "bunga" || !(a.terbayar > 0)) continue;
    const tgl = a.tanggal_lunas || a.jatuh;
    const k = kursPada(kurs, tgl);
    if (k == null) { kurang.push(tgl); continue; }
    baris(tgl.slice(0, 4)).bayar_grup_rp += a.terbayar * k;
  }
  // Aliran lain ke grup yang tidak teralokasi ke angsuran, mis. putar balik.
  const teralokasi = new Set((hasil.jadwal || []).flatMap((a) => a.bukti || []));
  for (const t of hasil.keluar_ke_grup || []) {
    if (teralokasi.has(t.tx)) continue;
    const k = kursPada(kurs, t.tanggal);
    if (k == null) { kurang.push(t.tanggal); continue; }
    baris(t.tanggal.slice(0, 4)).lain_ke_grup_rp += t.jumlah * k;
  }
  for (const s of dataMentah.spt || []) {
    const r = baris(String(s.tahun));
    if (s.biaya_bunga !== "" && s.biaya_bunga != null) r.bunga_spt_rp = Number(s.biaya_bunga);
    if (s.pph26_bunga !== "" && s.pph26_bunga != null) r.pph26_spt_rp = Number(s.pph26_bunga);
  }
  const tinggi = hasil.indikasi.filter((i) => i.keyakinan === "tinggi" && UNSUR_REKARAKTERISASI.has(i.unsur));
  const tBadan = tarif(aturan, "pph_badan");
  const t26 = tarif(aturan, "pph26_bunga");
  const masaAwal = opsi.tahunAwal ? String(opsi.tahunAwal) : null;
  const masaAkhir = opsi.tahunAkhir ? String(opsi.tahunAkhir) : null;
  const rinci = [...perTahun.values()]
    .filter((r) => (!masaAwal || r.tahun >= masaAwal) && (!masaAkhir || r.tahun <= masaAkhir))
    .sort((a, b) => a.tahun.localeCompare(b.tahun))
    .map((r) => {
      const dasarBadan = tinggi.length ? (r.bunga_spt_rp ?? r.bunga_akrual_rp) : 0;
      const pph26Seharusnya = t26 ? r.bayar_grup_rp * t26.tarif : null;
      return {
        ...r,
        koreksi_badan_rp: Math.round(dasarBadan),
        sumber_dasar_badan: tinggi.length ? (r.bunga_spt_rp != null ? "cfm. SPT" : "akrual jadwal klaim × kurs") : "tidak diusulkan",
        potensi_badan_rp: tBadan ? Math.round(dasarBadan * tBadan.tarif) : null,
        pph26_seharusnya_rp: pph26Seharusnya == null ? null : Math.round(pph26Seharusnya),
        potensi_pph26_rp: pph26Seharusnya == null ? null : Math.max(0, Math.round(pph26Seharusnya - (r.pph26_spt_rp || 0))),
      };
    });
  const jumlah = (k) => rinci.reduce((s, r) => s + (r[k] || 0), 0);
  return {
    rinci,
    total: {
      koreksi_badan_rp: jumlah("koreksi_badan_rp"),
      potensi_badan_rp: jumlah("potensi_badan_rp"),
      bayar_grup_rp: jumlah("bayar_grup_rp"),
      lain_ke_grup_rp: jumlah("lain_ke_grup_rp"),
      potensi_pph26_rp: jumlah("potensi_pph26_rp"),
    },
    tarif: { pph_badan: tBadan, pph26_bunga: t26 },
    dasar_rekarakterisasi: tinggi,
    kurs_kosong: [...new Set(kurang)].sort(),
  };
}

// ---------------------------------------------------------------------------
// Isian otomatis untuk KKA bagian II.B

export function rangkumIndikasi(hasil, potensi, aset) {
  const per = (u) => hasil.indikasi.filter((i) => i.unsur === u);
  const kalimat = hasil.indikasi.map((i) => `${i.unsur}: ${i.uraian} (keyakinan ${i.keyakinan}).`);
  const modus = [];
  if (per(UNSUR.tigaM).length) modus.push("dana pinjaman diputar kembali ke grup segera setelah pencairan (round-tripping)");
  if (per(UNSUR.pokok).length || per(UNSUR.gagalBayar).length) modus.push("pokok tidak dilunasi saat jatuh tempo dan grup tidak menagih");
  if (hasil.indikasi.some((i) => i.heuristik === "sumber_dana_pembayaran")) modus.push("angsuran dibayar dengan dana yang baru dikirim grup");
  if (per(UNSUR.dukungan).length) modus.push("grup menyuntikkan dana tanpa perjanjian saat pasar tertekan");
  return {
    badan: {
      jenis: "PPh Badan",
      indikasi_ketidakpatuhan: potensi.dasar_rekarakterisasi.length
        ? `Pembebanan biaya bunga atas pinjaman afiliasi berdenominasi ${aset} yang perilakunya tidak sejalan dengan utang (Pasal 18 ayat (3) UU PPh; Pasal 13 ayat (4) PMK 172/2023).`
        : "Belum ada indikasi keyakinan tinggi pada unsur substansi utang.",
      modus: modus.length ? `Indikasi modus: ${modus.join("; ")}.` : "",
      penjelasan: kalimat.join("\n"),
    },
    pph26: {
      jenis: "PPh Pasal 26",
      indikasi_ketidakpatuhan: potensi.total.bayar_grup_rp > 0
        ? "Pembayaran bunga ke alamat grup luar negeri tercatat on-chain; kewajiban pemotongan PPh Pasal 26 perlu diuji."
        : "Tidak ada pembayaran bunga ke alamat grup yang tercatat on-chain.",
      modus: potensi.total.lain_ke_grup_rp > 0 ? "Terdapat aliran lain ke grup di luar jadwal angsuran yang perlu dinilai sifatnya (pengembalian pokok terselubung, dividen terselubung, atau imbalan lain)." : "",
      penjelasan: `Bunga yang dibayar ke alamat grup menurut alokasi on-chain senilai Rp${Math.round(potensi.total.bayar_grup_rp).toLocaleString("id-ID")}; ` +
        `aliran lain ke grup di luar jadwal Rp${Math.round(potensi.total.lain_ke_grup_rp).toLocaleString("id-ID")} (kurs pajak per tanggal transaksi).`,
    },
  };
}
