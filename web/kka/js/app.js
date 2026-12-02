// Antarmuka Telusur KKA. Seluruh data tinggal di memori halaman; penyimpanan
// hanya lewat unduhan berkas .json atau, bila dicentang, localStorage peramban.

import { uji, potensiKoreksi, rangkumIndikasi, jadwalAngsuran, PARAMETER_BAWAAN } from "./mesin.js";
import { bacaCsv, tulisCsv, transferDariCsv, gabungTransfer, tabelDariCsv, alamat as normAlamat } from "./impor.js";
import { susunKka, esc, rupiah, PERAN_TTD, tautanTx, barisUsulan } from "./kka.js";
import { ambilTron, ambilEtherscan } from "./sumber.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const KUNCI_DRAF = "telusur-kka-draf";
const KUNCI_OTOMATIS = "telusur-kka-simpan-otomatis";

// ---------------------------------------------------------------------------
// Definisi kolom tabel

const PILIH = (...v) => ({ jenis: "pilih", pilihan: v });
const KOLOM = {
  tim: [
    { kunci: "peran", label: "Peran", ...PILIH(["analis1", "Analis I"], ["analis2", "Analis II"], ["atasan", "Atasan langsung"], ["administrator", "Pejabat administrator"], ["anggota", "Anggota lain"]) },
    { kunci: "nama", label: "Nama" }, { kunci: "nip", label: "NIP" }, { kunci: "jabatan", label: "Jabatan" },
  ],
  pengurus: [{ kunci: "nama", label: "Nama" }, { kunci: "npwp", label: "NPWP" }, { kunci: "alamat", label: "Alamat" }, { kunci: "keterangan", label: "Keterangan", alias: ["jabatan"] }],
  saham: [{ kunci: "nama", label: "Nama" }, { kunci: "npwp", label: "NPWP" }, { kunci: "alamat", label: "Alamat" },
    { kunci: "modal", label: "Jumlah Modal Disetor (Rp)", jenis: "angka", alias: ["modal disetor"] }, { kunci: "persen", label: "% Saham", jenis: "angka", alias: ["persen", "saham"] }],
  afiliasi: [{ kunci: "nama", label: "Nama" }, { kunci: "alamat", label: "Alamat" }, { kunci: "tin", label: "NPWP/TIN", alias: ["npwp", "tin"] },
    { kunci: "kegiatan", label: "Kegiatan Usaha" }, { kunci: "hubungan", label: "Bentuk Hubungan" }],
  transaksi: [{ kunci: "mitra", label: "Nama Mitra" }, { kunci: "jenis", label: "Jenis Transaksi" }, { kunci: "nilai", label: "Nilai (Rp)", jenis: "angka" }, { kunci: "metode", label: "Metode Penerapan Harga" }],
  prediktor: [{ kunci: "nama", label: "Prediktor" }, { kunci: "nilai", label: "Nilai Data" }],
  atribusi: [
    { kunci: "alamat", label: "Alamat", kode: true },
    { kunci: "jaringan", label: "Jaringan", ...PILIH(["tron", "TRON"], ["ethereum", "Ethereum"], ["bsc", "BNB Chain"], ["polygon", "Polygon"], ["bitcoin", "Bitcoin"]) },
    { kunci: "peran", label: "Peran", ...PILIH(["entitas", "entitas WP"], ["grup", "grup/pemberi pinjaman"], ["pihak_lain", "pihak lain"]) },
    { kunci: "tingkat", label: "Tingkat", ...PILIH(["terkonfirmasi", "terkonfirmasi"], ["mungkin", "mungkin"], ["dugaan", "dugaan (tidak diuji)"]) },
    { kunci: "dasar", label: "Dasar atribusi" },
  ],
  kurs: [{ kunci: "mulai", label: "Berlaku mulai", jenis: "tanggal", alias: ["tanggal"] }, { kunci: "kurs", label: "Rp per USD", jenis: "angka", alias: ["kurs", "nilai"] }],
  spt: [{ kunci: "tahun", label: "Tahun" }, { kunci: "biaya_bunga", label: "Biaya bunga cfm. SPT (Rp)", jenis: "angka" }, { kunci: "pph26_bunga", label: "PPh 26 atas bunga cfm. SPT (Rp)", jenis: "angka" }],
  peristiwa: [{ kunci: "tanggal", label: "Tanggal", jenis: "tanggal" }, { kunci: "uraian", label: "Uraian" }],
  transfer: [{ kunci: "tx", label: "tx" }, { kunci: "blok", label: "blok" }, { kunci: "waktu", label: "waktu" }, { kunci: "dari", label: "dari" },
    { kunci: "ke", label: "ke" }, { kunci: "aset", label: "aset" }, { kunci: "jumlah", label: "jumlah" }, { kunci: "jaringan", label: "jaringan" }],
};

function berkasBaru() {
  return {
    format: "telusur-kka", versi: 1, dibuat: new Date().toISOString(),
    penugasan: { sumber: "", nomor: "", tanggal: "", unit_es2: "", unit_es3: "",
      tim: PERAN_TTD.map((p) => ({ peran: p.kunci, nama: "", nip: "", jabatan: "" })) },
    profil: { identitas: {}, usulan: {}, pengurus: [], pemegang_saham: [], afiliasi: [], transaksi_afiliasi: [], kegiatan_usaha: "",
      sumber_pengurus: "Lampiran V SPT Tahunan PPh Badan", sumber_saham: "Lampiran V SPT Tahunan PPh Badan", sumber_afiliasi: "Lampiran 3A/3B SPT Tahunan PPh Badan" },
    kriteria: { crm_p2: { prediktor: [] }, crm_tp: { prediktor: [] }, variabel_lain: "" },
    onchain: { atribusi: [], transfer: [], jadwal: { aset: "USDT", pokok: "", tanggal_cair: "", jatuh_tempo: "", bunga_per_tahun: "", pembayaran_per_tahun: 4, sumber: "" },
      kurs: [], spt: [], peristiwa_pasar: [], tanggal_uji: "", parameter: {} },
    analisis: { jenis_pajak: [], bobot: { tinggi: 1, sedang: 0.6, rendah: 0.3 }, penjelasan_potensi: "", kualitatif: "", atensi_lain: "" },
    ketertagihan: { status: "", tunggakan: "", aset: "", analisis: "" },
    kesimpulan: "",
    usulan: { tahun: "", usulan: "", grup: "", pkku: "", up2: "" },
    persetujuan: { log: [] },
  };
}

// ---------------------------------------------------------------------------
// Keadaan

let B = berkasBaru();
let H = { hasil: null, potensi: null, galat: null, sidik: "" };
let halamanKini = "penugasan";
let cadanganIsi = null;
const kunciApi = { nilai: "" }; // hanya di memori

const ambilJalur = (obj, jalur) => jalur.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
function aturJalur(obj, jalur, nilai) {
  const k = jalur.split(".");
  let o = obj;
  for (const x of k.slice(0, -1)) o = o[x] ??= {};
  o[k.at(-1)] = nilai;
}

function pesan(teks, ms = 3200) {
  const el = $("#pesan");
  el.textContent = teks;
  el.classList.add("tampil");
  clearTimeout(pesan.t);
  pesan.t = setTimeout(() => el.classList.remove("tampil"), ms);
}

function unduh(nama, isi, jenis) {
  const url = URL.createObjectURL(new Blob([isi], { type: jenis }));
  const a = Object.assign(document.createElement("a"), { href: url, download: nama });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const namaBerkas = (akhiran) => {
  const n = (B.profil.identitas.nama || "berkas").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "berkas";
  return `KKA-${n}-${new Date().toISOString().slice(0, 10)}.${akhiran}`;
};

// ---------------------------------------------------------------------------
// Hitung ulang

let aturan = null;
async function muatAturan() {
  try { aturan = await (await fetch("aturan.json", { cache: "no-cache" })).json(); }
  catch { aturan = null; pesan("aturan.json tidak terbaca; potensi pajak tidak dihitung."); }
}

function dataUji() {
  const oc = B.onchain;
  const p = Object.fromEntries(Object.entries(oc.parameter || {}).filter(([, v]) => v !== "" && v != null && !Number.isNaN(Number(v))).map(([k, v]) => [k, Number(v)]));
  return { atribusi: oc.atribusi, transfer: oc.transfer, jadwal: oc.jadwal, peristiwa_pasar: oc.peristiwa_pasar, tanggal_uji: oc.tanggal_uji || null, kurs: oc.kurs, spt: oc.spt, parameter: p };
}

function kekuranganUji() {
  const oc = B.onchain, j = oc.jadwal, k = [];
  if (!oc.atribusi.some((a) => a.peran === "entitas" && a.alamat)) k.push("alamat entitas wajib pajak di register atribusi");
  if (!oc.atribusi.some((a) => a.peran === "grup" && a.alamat)) k.push("alamat grup atau pemberi pinjaman di register atribusi");
  if (!j.aset || !(Number(j.pokok) > 0) || !j.tanggal_cair || !j.jatuh_tempo || j.bunga_per_tahun === "") k.push("klaim pinjaman lengkap (aset, pokok, tanggal cair, jatuh tempo, bunga)");
  if (!oc.transfer.length) k.push("transfer on-chain (impor CSV atau ambil dari penyedia)");
  return k;
}

function hitung() {
  H.hasil = H.potensi = H.galat = null;
  if (kekuranganUji().length) return;
  try {
    const d = dataUji();
    H.hasil = uji(d, d.parameter);
    const [awal, akhir] = [B.profil.usulan.masa_awal, B.profil.usulan.masa_akhir].map((m) => (String(m || "").match(/(\d{4})/) || [])[1]);
    H.potensi = potensiKoreksi(d, H.hasil, aturan, { tahunAwal: awal, tahunAkhir: akhir });
  } catch (e) {
    H.galat = e.message;
  }
}

function isiTanpaPersetujuan() {
  const { persetujuan, dibuat, diubah, ...isi } = B;
  return JSON.stringify(isi);
}

async function hitungSidik() {
  const data = new TextEncoder().encode(isiTanpaPersetujuan());
  if (globalThis.crypto?.subtle) {
    const h = await crypto.subtle.digest("SHA-256", data);
    H.sidik = [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
  } else {
    H.sidik = "tidak tersedia (buka lewat https)";
  }
}

// Status alur dihitung dari riwayat paraf yang sidiknya masih sama dengan isi.
function statusAlur() {
  const log = B.persetujuan.log || [];
  const terakhir = (peran, aksi) => [...log].reverse().find((l) => l.peran === peran && (!aksi || aksi.includes(l.aksi)));
  const kembali = [...log].reverse().find((l) => l.aksi === "kembalikan");
  const sah = (l) => l && l.sidik === H.sidik && (!kembali || l.waktu > kembali.waktu);
  const s = {
    analis1: terakhir("analis1", ["paraf"]), analis2: terakhir("analis2", ["paraf"]),
    atasan: terakhir("atasan", ["setuju"]), administrator: terakhir("administrator", ["mengetahui"]), kembali,
  };
  s.ok = { analis1: sah(s.analis1), analis2: sah(s.analis2), atasan: sah(s.atasan), administrator: sah(s.administrator) };
  if (s.ok.atasan && s.ok.administrator) s.status = "selesai";
  else if (s.ok.atasan) s.status = "disetujui";
  else if (s.ok.analis1 && s.ok.analis2) s.status = "menunggu";
  else if (kembali && !(s.analis1 && s.analis1.waktu > kembali.waktu)) s.status = "dikembalikan";
  else s.status = "draf";
  return s;
}
const LABEL_STATUS = { draf: "Draf", menunggu: "Menunggu persetujuan", dikembalikan: "Dikembalikan", disetujui: "Disetujui", selesai: "Disetujui dan diketahui" };

let jadwalSegarkan = null;
function berubah({ segera = false } = {}) {
  B.diubah = new Date().toISOString();
  clearTimeout(jadwalSegarkan);
  const kerja = async () => {
    hitung();
    await hitungSidik();
    simpanOtomatis();
    segarkanUmum();
    if (halamanKini !== "profil" && halamanKini !== "penugasan" && halamanKini !== "kriteria") tampilkan(halamanKini, { pertahankanGulir: true, lewatiIsian: true });
  };
  if (segera) kerja(); else jadwalSegarkan = setTimeout(kerja, 250);
}

function simpanOtomatis() {
  if (!$("#simpan-otomatis").checked) return;
  try { localStorage.setItem(KUNCI_DRAF, JSON.stringify(B)); $("#catatan-simpan").textContent = `Draf tersimpan di peramban ini ${new Date().toLocaleTimeString("id-ID")}`; }
  catch { $("#catatan-simpan").textContent = "Draf tidak dapat disimpan di peramban ini"; }
}

// ---------------------------------------------------------------------------
// Pengikatan isian

function tulisIsian(akar = document) {
  for (const el of $$("[data-ikat]", akar)) {
    let v = ambilJalur(B, el.dataset.ikat);
    if (el.dataset.jenis === "persen" && v !== "" && v != null) v = +(Number(v) * 100).toFixed(6);
    el.value = v ?? "";
  }
  for (const el of $$(".tabel-sunting", akar)) gambarTabel(el);
}

function bacaNilai(el) {
  const v = el.value;
  if (el.dataset.jenis === "angka") return v === "" ? "" : Number(String(v).replace(",", "."));
  if (el.dataset.jenis === "persen") return v === "" ? "" : Number(String(v).replace(",", ".")) / 100;
  return v;
}

function gambarTabel(wadah) {
  const jalur = wadah.dataset.tabel;
  const kolom = KOLOM[wadah.dataset.kolom];
  const baris = ambilJalur(B, jalur) || [];
  const sel = (k, r, i) => {
    const v = r[k.kunci] ?? "";
    const atr = `data-baris="${i}" data-k="${k.kunci}"${k.jenis === "angka" ? ' data-jenis="angka" inputmode="decimal"' : ""}${k.kode ? ' class="kode"' : ""}`;
    if (k.jenis === "pilih") return `<select ${atr}><option value=""></option>${k.pilihan.map(([n, l]) => `<option value="${esc(n)}"${n === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    return `<input ${atr} ${k.jenis === "tanggal" ? 'type="date"' : ""} value="${esc(v)}" aria-label="${esc(k.label)} baris ${i + 1}">`;
  };
  wadah.innerHTML = `<table><thead><tr><th></th>${kolom.map((k) => `<th>${esc(k.label)}</th>`).join("")}<th></th></tr></thead><tbody>${
    baris.length ? baris.map((r, i) => `<tr><td class="no">${i + 1}</td>${kolom.map((k) => `<td>${sel(k, r, i)}</td>`).join("")}<td><button class="hapus" data-hapus="${i}" title="Hapus baris" aria-label="Hapus baris ${i + 1}"><svg width="12" height="12" viewBox="0 0 12 12"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.5"/></svg></button></td></tr>`).join("")
      : `<tr><td></td><td class="kosong-tabel" colspan="${kolom.length + 1}">Belum ada baris.</td></tr>`
  }</tbody></table><div class="baris-tombol"><button class="tombol" data-tambah>Tambah baris</button><label class="tombol">Impor CSV<input type="file" accept=".csv,text/csv" data-impor-tabel hidden></label><button class="tombol" data-templat>Unduh templat</button></div>`;
}

document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.ikat) {
    aturJalur(B, el.dataset.ikat, bacaNilai(el));
    if (el.dataset.ikat.startsWith("profil.identitas.nama")) segarkanUmum();
    berubah();
    return;
  }
  const wadah = el.closest(".tabel-sunting");
  if (wadah && el.dataset.k) {
    const baris = ambilJalur(B, wadah.dataset.tabel);
    let v = bacaNilai(el);
    if (wadah.dataset.kolom === "atribusi" && el.dataset.k === "alamat") v = normAlamat(v);
    baris[Number(el.dataset.baris)][el.dataset.k] = v;
    berubah();
    return;
  }
  const j = el.closest("[data-jenis-ke]");
  if (j && el.dataset.f) {
    const r = B.analisis.jenis_pajak[Number(j.dataset.jenisKe)];
    r[el.dataset.f] = el.dataset.jenis === "angka" ? (el.value === "" ? "" : Number(el.value)) : el.value;
    if (["cfm_spt", "cfm_petugas"].includes(el.dataset.f) && r.cfm_spt !== "" && r.cfm_petugas !== "") {
      r.potensi = Number(r.cfm_petugas) - Number(r.cfm_spt);
      const p = $(`[data-f="potensi"]`, j);
      if (p) p.value = r.potensi;
    }
    berubah();
  }
});
document.addEventListener("change", (e) => {
  const el = e.target;
  if (el.matches("select") && (el.dataset.ikat || el.dataset.k || el.dataset.f)) el.dispatchEvent(new Event("input", { bubbles: true }));
  if (el.matches("[data-impor-tabel]")) imporTabel(el);
  if (el.matches("[data-aksi=impor-transfer]")) imporTransfer(el);
  if (el.matches("[data-aksi=buka]")) bukaBerkas(el);
  if (el.id === "simpan-otomatis") {
    localStorage.setItem(KUNCI_OTOMATIS, el.checked ? "ya" : "tidak");
    if (el.checked) simpanOtomatis();
    else { localStorage.removeItem(KUNCI_DRAF); $("#catatan-simpan").textContent = "Draf di peramban ini dihapus"; }
  }
  if (el.id === "kunci-api") kunciApi.nilai = el.value;
});

async function imporTabel(input) {
  const wadah = input.closest(".tabel-sunting");
  const kolom = KOLOM[wadah.dataset.kolom];
  const baris = [];
  for (const f of input.files) baris.push(...tabelDariCsv(bacaCsv(await f.text()), kolom));
  const isi = baris.filter((r) => Object.values(r).some((v) => v !== "" && !Number.isNaN(v)));
  if (wadah.dataset.kolom === "atribusi") isi.forEach((r) => (r.alamat = normAlamat(r.alamat)));
  ambilJalur(B, wadah.dataset.tabel).push(...isi);
  input.value = "";
  gambarTabel(wadah);
  pesan(`${isi.length} baris diimpor.`);
  berubah();
}

async function imporTransfer(input) {
  let tambah = 0, dup = 0;
  const tolak = [];
  for (const f of input.files) {
    const jar = /tron/i.test(f.name) ? "tron" : /eth/i.test(f.name) ? "ethereum" : "";
    const { transfer, ditolak } = transferDariCsv(bacaCsv(await f.text()), { jaringan: jar });
    const g = gabungTransfer(B.onchain.transfer, transfer);
    B.onchain.transfer = g.transfer;
    tambah += g.ditambah; dup += g.duplikat;
    tolak.push(...ditolak.map((d) => `${f.name} baris ${d.baris}: ${d.alasan}`));
  }
  input.value = "";
  pesan(`${tambah} transfer ditambahkan${dup ? `, ${dup} duplikat dibuang` : ""}${tolak.length ? `, ${tolak.length} baris ditolak` : ""}.`, 5000);
  if (tolak.length) console.warn("Baris ditolak:\n" + tolak.join("\n"));
  berubah({ segera: true });
}

async function bukaBerkas(input) {
  const f = input.files[0];
  input.value = "";
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (data.format !== "telusur-kka") throw new Error("Berkas ini bukan berkas Telusur KKA.");
    gantiBerkas(data);
    pesan(`Berkas ${f.name} dibuka.`);
  } catch (e) {
    pesan(`Berkas tidak dapat dibuka: ${e.message}`, 6000);
  }
}

function gantiBerkas(data) {
  const dasar = berkasBaru();
  const gabung = (a, b) => {
    for (const [k, v] of Object.entries(b || {})) {
      if (v && typeof v === "object" && !Array.isArray(v) && a[k] && typeof a[k] === "object" && !Array.isArray(a[k])) gabung(a[k], v);
      else a[k] = v;
    }
    return a;
  };
  B = gabung(dasar, data);
  cadanganIsi = null;
  $("#sambutan").hidden = true;
  berubah({ segera: true });
  tampilkan(halamanKini);
}

// ---------------------------------------------------------------------------
// Klik

document.addEventListener("click", async (e) => {
  const t = e.target.closest("button,[data-ke]");
  if (!t) return;
  if (t.dataset.ke) { tampilkan(t.dataset.ke); return; }
  const wadah = t.closest(".tabel-sunting");
  if (wadah) {
    const baris = ambilJalur(B, wadah.dataset.tabel);
    if (t.hasAttribute("data-tambah")) {
      baris.push(Object.fromEntries(KOLOM[wadah.dataset.kolom].map((k) => [k.kunci, ""])));
      gambarTabel(wadah);
      $$("tbody tr:last-child input, tbody tr:last-child select", wadah)[0]?.focus();
      berubah();
    } else if (t.dataset.hapus != null) {
      baris.splice(Number(t.dataset.hapus), 1);
      gambarTabel(wadah);
      berubah();
    } else if (t.hasAttribute("data-templat")) {
      const k = KOLOM[wadah.dataset.kolom];
      unduh(`templat-${wadah.dataset.kolom}.csv`, tulisCsv([], k.map((x) => x.label)), "text/csv");
    }
    return;
  }
  const aksi = t.dataset.aksi;
  if (!aksi) return;
  const peta = {
    baru: () => { gantiBerkas(berkasBaru()); tampilkan("penugasan"); pesan("Berkas baru dibuat."); },
    contoh: async () => {
      const data = await (await fetch("contoh/berkas-sintetis.json")).json();
      gantiBerkas(data);
      tampilkan("analisis");
      pesan("Contoh sintetis dimuat. Semua nama, alamat, dan transaksi fiktif.", 5000);
    },
    "tutup-sambutan": () => { $("#sambutan").hidden = true; },
    simpan: () => { unduh(namaBerkas("json"), JSON.stringify(B, null, 1), "application/json"); pesan("Berkas diunduh. Simpan di folder kerja yang aman."); },
    templat: () => unduh("templat-transfer.csv", tulisCsv([], KOLOM.transfer.map((k) => k.kunci)), "text/csv"),
    "hapus-transfer": () => {
      if (!B.onchain.transfer.length) return;
      cadanganIsi = { transfer: B.onchain.transfer };
      B.onchain.transfer = [];
      berubah({ segera: true });
      pesan("Semua transfer dihapus.");
    },
    ambil: ambilDariPenyedia,
    "isi-otomatis": isiOtomatis,
    "urungkan-isi": () => {
      if (!cadanganIsi?.jenis) return;
      B.analisis.jenis_pajak = cadanganIsi.jenis;
      B.analisis.penjelasan_potensi = cadanganIsi.penjelasan;
      cadanganIsi = null;
      $("[data-aksi=urungkan-isi]").hidden = true;
      tulisIsian($("#h-analisis"));
      berubah({ segera: true });
    },
    "tambah-jenis": () => {
      B.analisis.jenis_pajak.push({ jenis: "", indikasi_ketidakpatuhan: "", modus: "", penjelasan: "", cfm_spt: "", cfm_petugas: "", potensi: "", kolektabilitas: "sedang" });
      gambarEditorJenis();
      berubah();
    },
    "hapus-jenis": () => { B.analisis.jenis_pajak.splice(Number(t.dataset.i), 1); gambarEditorJenis(); berubah(); },
    "draf-kesimpulan": () => { B.kesimpulan = drafKesimpulan(); $("[data-ikat=kesimpulan]").value = B.kesimpulan; berubah(); },
    cetak: () => window.print(),
    "unduh-doc": unduhDoc,
    "unduh-indikasi": () => {
      if (!H.hasil) return pesan("Belum ada hasil uji.");
      unduh(namaBerkas("indikasi.csv").replace(".indikasi.csv", "-indikasi.csv"),
        tulisCsv(H.hasil.indikasi.map((i) => ({ ...i, bukti: i.bukti.join(";") })), ["unsur", "heuristik", "keyakinan", "uraian", "bukti"]), "text/csv");
    },
    tindak: () => tindak(t.dataset.peran, t.dataset.tindakan),
    "unduh-usulan": () => {
      const s = statusAlur();
      if (!s.ok.atasan) return pesan("Keluaran tersedia setelah KKA disetujui atasan langsung.");
      const kel = $("input[name=keluaran]:checked").value;
      unduh(namaBerkas("csv").replace(".csv", "-usulan.csv"), tulisCsv([barisUsulan(B, H.sidik, kel)]), "text/csv");
    },
  };
  if (peta[aksi]) { e.preventDefault(); await peta[aksi](); }
});

// ---------------------------------------------------------------------------
// Ambil dari penyedia

async function ambilDariPenyedia() {
  const penyedia = $("#penyedia").value;
  const ent = B.onchain.atribusi.filter((a) => a.peran === "entitas" && a.alamat && ["terkonfirmasi", "mungkin"].includes(a.tingkat) && (a.jaringan || penyedia) === penyedia);
  const kabar = (s) => ($("#kabar-ambil").textContent = s);
  if (!ent.length) return pesan(`Tidak ada alamat entitas berjaringan ${penyedia} di register.`);
  const tombol = $("[data-aksi=ambil]");
  tombol.disabled = true;
  let total = 0;
  try {
    for (const a of ent) {
      const opsi = { kunci: kunciApi.nilai || $("#kunci-api").value, mulai: $("#ambil-mulai").value, sampai: $("#ambil-sampai").value, kabar };
      const baru = penyedia === "tron" ? await ambilTron(a.alamat, opsi) : await ambilEtherscan(a.alamat, opsi);
      const g = gabungTransfer(B.onchain.transfer, baru);
      B.onchain.transfer = g.transfer;
      total += g.ditambah;
    }
    kabar(`Selesai: ${total} transfer baru.`);
    berubah({ segera: true });
  } catch (err) {
    kabar(err.message.includes("Failed to fetch") ? "Permintaan diblokir peramban atau jaringan. Gunakan impor CSV dari penjelajah." : err.message);
  } finally {
    tombol.disabled = false;
  }
}

// ---------------------------------------------------------------------------
// Halaman

function tampilkan(nama, { pertahankanGulir = false, lewatiIsian = false } = {}) {
  const gulir = $("#utama").scrollTop;
  halamanKini = nama;
  $$(".halaman").forEach((h) => h.classList.toggle("aktif", h.id === `h-${nama}`));
  $$("nav.kiri [data-ke]").forEach((b) => (b.dataset.ke === nama ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current")));
  const hal = $(`#h-${nama}`);
  if (!lewatiIsian) tulisIsian(hal);
  ({ onchain: gambarOnchain, analisis: gambarAnalisis, usulan: gambarUsulan, kka: gambarKka, persetujuan: gambarPersetujuan })[nama]?.();
  if (pertahankanGulir) $("#utama").scrollTop = gulir;
  else $("#utama").scrollTop = 0;
  if (!lewatiIsian) history.replaceState(null, "", `#${nama}`);
}

function segarkanUmum() {
  $("#nama-wp").textContent = B.profil.identitas.nama || "Berkas baru";
  const s = statusAlur();
  const l = $("#lencana-status");
  l.dataset.s = s.status;
  l.textContent = LABEL_STATUS[s.status];
  const lengkap = {
    penugasan: !!(B.penugasan.sumber && B.penugasan.tim.find((t) => t.peran === "analis1")?.nama),
    profil: !!(B.profil.identitas.nama && B.profil.identitas.npwp),
    kriteria: !!(B.kriteria.crm_p2.risiko || B.kriteria.crm_tp.risiko || B.kriteria.variabel_lain),
    onchain: !kekuranganUji().length,
    analisis: B.analisis.jenis_pajak.length > 0,
    usulan: !!(B.kesimpulan && B.usulan.usulan),
    kka: !!H.sidik && !kekuranganUji().length,
    persetujuan: s.status === "selesai",
  };
  $$("nav.kiri [data-ke]").forEach((b) => (b.dataset.lengkap = lengkap[b.dataset.ke] ? "ya" : "tidak"));
}

function gambarOnchain() {
  const tr = B.onchain.transfer;
  const peran = new Map(B.onchain.atribusi.map((a) => [a.alamat, a.peran]));
  const label = (a) => { const p = peran.get(a); return `<span class="hash" title="${esc(a)}">${esc(a.length > 18 ? a.slice(0, 8) + "…" + a.slice(-6) : a)}</span>${p ? ` <span class="redup">${esc(p === "pihak_lain" ? "pihak lain" : p)}</span>` : ""}`; };
  const tampil = tr.slice().sort((a, b) => String(a.waktu).localeCompare(String(b.waktu))).slice(0, 300);
  $("#daftar-transfer").innerHTML = tr.length
    ? `<p class="bantu">${tr.length.toLocaleString("id-ID")} transfer dimuat${tr.length > 300 ? "; 300 pertama ditampilkan" : ""}.</p><div class="gulir"><table class="baca"><thead><tr><th>Waktu (UTC)</th><th>Dari</th><th>Ke</th><th class="ka">Jumlah</th><th>Aset</th><th>Hash</th></tr></thead><tbody>${
      tampil.map((t) => { const url = tautanTx(t.tx, t.jaringan); return `<tr><td>${esc(String(t.waktu).replace("T", " ").replace("Z", ""))}</td><td>${label(t.dari)}</td><td>${label(t.ke)}</td><td class="ka">${Number(t.jumlah).toLocaleString("id-ID")}</td><td>${esc(t.aset)}</td><td>${url ? `<a class="hash" href="${esc(url)}" target="_blank" rel="noopener">${esc(t.tx.slice(0, 10))}…</a>` : `<span class="hash">${esc(t.tx.slice(0, 10))}</span>`}</td></tr>`; }).join("")
    }</tbody></table></div>`
    : `<p class="redup">Belum ada transfer.</p>`;
}

const yakinHtml = (y) => `<span class="yakin" data-y="${esc(y)}"><i><b></b><b></b><b></b></i>${esc(y)}</span>`;

function gambarAnalisis() {
  const kurang = kekuranganUji();
  $("#hasil-kosong").hidden = !(kurang.length || H.galat);
  $("#hasil-isi").hidden = !!(kurang.length || H.galat);
  $("#judul-analisis").textContent = "Analisis";
  if (kurang.length || H.galat) {
    $("#hasil-kosong").innerHTML = H.galat
      ? `<h2>Uji belum dapat dijalankan</h2><p>${esc(H.galat)}</p>`
      : `<h2>Uji belum dapat dijalankan</h2><p>Lengkapi dulu di tahap <a href="#onchain" data-ke="onchain">Data on-chain</a>:</p><ul>${kurang.map((k) => `<li>${esc(k)}</li>`).join("")}</ul>`;
  } else {
    const h = H.hasil, p = H.potensi;
    const tinggi = h.indikasi.filter((i) => i.keyakinan === "tinggi").length;
    $("#judul-analisis").textContent = `${h.indikasi.length} indikasi, ${tinggi} berkeyakinan tinggi`;
    $("#daftar-indikasi").innerHTML = h.indikasi.map((i) => {
      const jar = B.onchain.atribusi.find((a) => a.jaringan)?.jaringan;
      return `<li><span class="k">${esc(i.unsur.split(".")[0])}</span><div><b>${esc(i.unsur.replace(/^[\d-]+\.\s*/, ""))}</b></div><p>${esc(i.uraian)}</p><div class="meta">${yakinHtml(i.keyakinan)}<span class="kode">${esc(i.heuristik)}</span>${i.bukti.map((tx) => { const u = tautanTx(tx, jar); return u ? `<a class="hash" href="${esc(u)}" target="_blank" rel="noopener">${esc(tx.slice(0, 10))}…</a>` : `<span class="hash">${esc(tx.slice(0, 10))}</span>`; }).join("")}</div></li>`;
    }).join("");
    const j = B.onchain.jadwal;
    const jumlahStatus = (pref) => h.jadwal.filter((x) => x.status.startsWith(pref)).length;
    $("#fakta").innerHTML = [
      ["Pencairan cocok", h.pencairan ? `${h.pencairan.tanggal}` : "tidak ditemukan"],
      ["Transfer grup ke entitas", h.jumlah_transfer.masuk], ["Transfer entitas ke grup", h.jumlah_transfer.keluar],
      ["Angsuran tepat waktu", jumlahStatus("tepat")], ["Angsuran terlambat", jumlahStatus("terlambat")], ["Angsuran tidak dibayar", jumlahStatus("tidak")],
      ["Pokok klaim", `${Number(j.pokok).toLocaleString("id-ID")} ${esc(j.aset)}`],
    ].map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("");
    $("#potensi").innerHTML = `<dl class="fakta">
      <dt>Koreksi biaya bunga</dt><dd>${rupiah(p.total.koreksi_badan_rp) || "Rp0"}</dd>
      <dt>Potensi PPh Badan</dt><dd>${p.tarif.pph_badan ? rupiah(p.total.potensi_badan_rp) || "Rp0" : "tarif tidak terbaca"}</dd>
      <dt>Bunga dibayar ke grup</dt><dd>${rupiah(p.total.bayar_grup_rp) || "Rp0"}</dd>
      <dt>Aliran lain ke grup</dt><dd>${rupiah(p.total.lain_ke_grup_rp) || "Rp0"}</dd>
      <dt>Potensi PPh Pasal 26</dt><dd>${p.tarif.pph26_bunga ? rupiah(p.total.potensi_pph26_rp) || "Rp0" : "tarif tidak terbaca"}</dd></dl>
      ${p.kurs_kosong.length ? `<p class="peringatan">Kurs pajak belum ada untuk ${p.kurs_kosong.length} tanggal (mis. ${esc(p.kurs_kosong[0])}). Lengkapi tabel kurs di tahap 4.</p>` : ""}
      <p class="bantu" style="margin-top:10px">Tarif dibaca dari tax_rules.yaml. Rincian per tahun ada di naskah KKA bagian II.B.</p>`;
    $("#tabel-jadwal").innerHTML = `<table class="baca"><thead><tr><th>Ke</th><th>Jenis</th><th>Jatuh tempo</th><th class="ka">Jumlah</th><th class="ka">Terbayar</th><th>Tanggal lunas</th><th>Status</th><th>Sumber dana</th></tr></thead><tbody>${
      h.jadwal.map((r) => `<tr class="${/terlambat|tidak/.test(r.status) ? "status-buruk" : ""}"><td>${r.ke}</td><td>${r.jenis}</td><td>${r.jatuh}</td><td class="ka">${r.jumlah.toLocaleString("id-ID")}</td><td class="ka">${r.terbayar.toLocaleString("id-ID")}</td><td>${r.tanggal_lunas}</td><td class="status">${r.status}</td><td>${r.sumber_dana}</td></tr>`).join("")}</tbody></table>`;
    gambarLinimasa();
  }
  gambarEditorJenis();
  $("[data-aksi=urungkan-isi]").hidden = !cadanganIsi?.jenis;
}

// Linimasa: baris atas klaim (jatuh tempo), baris bawah aliran on-chain grup.
function gambarLinimasa() {
  const h = H.hasil, j = B.onchain.jadwal;
  const masuk = [], keluar = [];
  const ent = new Set(B.onchain.atribusi.filter((a) => a.peran === "entitas").map((a) => a.alamat));
  const grup = new Set(B.onchain.atribusi.filter((a) => a.peran === "grup").map((a) => a.alamat));
  for (const t of B.onchain.transfer) {
    if (String(t.aset).toUpperCase() !== String(j.aset).toUpperCase()) continue;
    if (grup.has(t.dari) && ent.has(t.ke)) masuk.push(t);
    if (ent.has(t.dari) && grup.has(t.ke)) keluar.push(t);
  }
  const ms = (d) => Date.parse(String(d).length === 10 ? d + "T00:00:00Z" : d);
  const semua = [ms(j.tanggal_cair), ms(j.jatuh_tempo), ...masuk.map((t) => ms(t.waktu)), ...keluar.map((t) => ms(t.waktu))];
  const t0 = Math.min(...semua) - 20 * 864e5, t1 = Math.max(...semua) + 20 * 864e5;
  const L = 960, kiri = 120, kanan = 20, x = (t) => kiri + ((t - t0) / (t1 - t0)) * (L - kiri - kanan);
  const yKlaim = 46, yMasuk = 118, yKeluar = 160;
  const maks = Math.max(...masuk.map((t) => t.jumlah), ...keluar.map((t) => t.jumlah), 1);
  const r = (v) => 3 + 13 * Math.sqrt(v / maks);
  const bagian = [];
  // sumbu tahun
  for (let th = new Date(t0).getUTCFullYear(); th <= new Date(t1).getUTCFullYear() + 1; th++) {
    const tt = Date.UTC(th, 0, 1);
    if (tt < t0 || tt > t1) continue;
    bagian.push(`<line class="sumbu" x1="${x(tt)}" x2="${x(tt)}" y1="16" y2="196" stroke-dasharray="2 3"/><text x="${x(tt) + 4}" y="14">${th}</text>`);
  }
  bagian.push(`<line class="sumbu" x1="${kiri}" x2="${L - kanan}" y1="${yKlaim}" y2="${yKlaim}"/><line class="sumbu" x1="${kiri}" x2="${L - kanan}" y1="${(yMasuk + yKeluar) / 2}" y2="${(yMasuk + yKeluar) / 2}"/>`);
  bagian.push(`<text class="label-baris" x="0" y="${yKlaim + 4}">Klaim WP</text><text class="label-baris" x="0" y="${yMasuk + 4}">Grup ke WP</text><text class="label-baris" x="0" y="${yKeluar + 4}">WP ke grup</text>`);
  // garis penghubung jatuh tempo ke pelunasan
  for (const a of h.jadwal) {
    const buruk = /terlambat|tidak/.test(a.status);
    const warna = buruk ? "var(--risiko)" : "var(--teks-3)";
    if (a.tanggal_lunas) bagian.push(`<path d="M${x(ms(a.jatuh))} ${yKlaim + 6} C ${x(ms(a.jatuh))} ${yKlaim + 60}, ${x(ms(a.tanggal_lunas))} ${yKeluar - 50}, ${x(ms(a.tanggal_lunas))} ${yKeluar - 6}" fill="none" stroke="${warna}" stroke-width="1.2" ${buruk ? "" : 'stroke-opacity=".6"'}/>`);
    const s = a.jenis === "pokok" ? 7 : 4.5;
    bagian.push(`<g><title>${esc(`${a.jenis} ke-${a.ke}, jatuh ${a.jatuh}: ${a.status}`)}</title><rect x="${x(ms(a.jatuh)) - s}" y="${yKlaim - s}" width="${2 * s}" height="${2 * s}" transform="rotate(45 ${x(ms(a.jatuh))} ${yKlaim})" fill="${a.status === "tidak dibayar" ? "var(--panel)" : buruk ? "var(--risiko)" : "var(--teks)"}" stroke="${buruk ? "var(--risiko)" : "var(--teks)"}" stroke-width="1.5"/></g>`);
  }
  // pencairan
  bagian.push(`<g><title>Klaim pencairan ${esc(j.tanggal_cair)}</title><line x1="${x(ms(j.tanggal_cair))}" x2="${x(ms(j.tanggal_cair))}" y1="${yKlaim - 12}" y2="${yKlaim + 12}" stroke="var(--bursa)" stroke-width="2.5"/></g>`);
  const bukti = new Set(h.indikasi.flatMap((i) => i.bukti));
  const titik = (t, y) => `<g><title>${esc(`${String(t.waktu).slice(0, 10)}: ${Number(t.jumlah).toLocaleString("id-ID")} ${t.aset}\n${t.tx}`)}</title><circle cx="${x(ms(t.waktu))}" cy="${y}" r="${r(t.jumlah)}" fill="${bukti.has(t.tx) ? "var(--risiko)" : "var(--bursa)"}" fill-opacity=".28" stroke="${bukti.has(t.tx) ? "var(--risiko)" : "var(--bursa)"}" stroke-width="1.3"/></g>`;
  masuk.forEach((t) => bagian.push(titik(t, yMasuk)));
  keluar.forEach((t) => bagian.push(titik(t, yKeluar)));
  $("#linimasa").innerHTML = `<svg viewBox="0 0 ${L} 200" role="img" aria-label="Linimasa jadwal klaim dan aliran on-chain">${bagian.join("")}</svg>
    <div class="legenda"><span><svg width="12" height="12"><rect x="2" y="2" width="8" height="8" transform="rotate(45 6 6)" fill="var(--teks)"/></svg>angsuran tepat waktu</span>
    <span><svg width="12" height="12"><rect x="2" y="2" width="8" height="8" transform="rotate(45 6 6)" fill="var(--risiko)"/></svg>terlambat</span>
    <span><svg width="12" height="12"><rect x="2" y="2" width="8" height="8" transform="rotate(45 6 6)" fill="#fff" stroke="var(--risiko)" stroke-width="1.5"/></svg>tidak dibayar</span>
    <span><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="var(--bursa)" fill-opacity=".28" stroke="var(--bursa)"/></svg>transfer, luas sebanding nilai</span>
    <span><svg width="12" height="12"><circle cx="6" cy="6" r="5" fill="var(--risiko)" fill-opacity=".28" stroke="var(--risiko)"/></svg>transfer yang menjadi bukti indikasi</span></div>`;
}

function gambarEditorJenis() {
  const daftar = B.analisis.jenis_pajak;
  $("#editor-jenis").innerHTML = daftar.length ? daftar.map((r, i) => `<div class="jenis" data-jenis-ke="${i}">
    <div class="kepala"><input data-f="jenis" value="${esc(r.jenis)}" placeholder="Jenis pajak" aria-label="Jenis pajak"><button class="tombol bahaya" data-aksi="hapus-jenis" data-i="${i}">Hapus</button></div>
    <label>i. Indikasi ketidakpatuhan<textarea data-f="indikasi_ketidakpatuhan" rows="2">${esc(r.indikasi_ketidakpatuhan)}</textarea></label>
    <label>ii. Indikasi modus<textarea data-f="modus" rows="2">${esc(r.modus)}</textarea></label>
    <label>iii. Penjelasan dan analisis<textarea data-f="penjelasan" rows="4">${esc(r.penjelasan)}</textarea></label>
    <div class="kisi"><label>cfm. SPT (Rp)<input data-f="cfm_spt" data-jenis="angka" inputmode="decimal" value="${esc(r.cfm_spt)}"></label>
    <label>cfm. Petugas (Rp)<input data-f="cfm_petugas" data-jenis="angka" inputmode="decimal" value="${esc(r.cfm_petugas)}"></label>
    <label>Potensi koreksi (Rp)<input data-f="potensi" data-jenis="angka" inputmode="decimal" value="${esc(r.potensi)}"></label>
    <label>Kolektabilitas<select data-f="kolektabilitas">${["tinggi", "sedang", "rendah"].map((k) => `<option${k === r.kolektabilitas ? " selected" : ""}>${k}</option>`).join("")}</select></label></div></div>`).join("")
    : `<p class="redup">Belum ada jenis pajak. Pakai tombol isi dari hasil uji atau tambahkan sendiri.</p>`;
}

function isiOtomatis() {
  if (!H.hasil) return pesan("Jalankan uji dulu: lengkapi data on-chain.");
  cadanganIsi = { jenis: structuredClone(B.analisis.jenis_pajak), penjelasan: B.analisis.penjelasan_potensi };
  const r = rangkumIndikasi(H.hasil, H.potensi, B.onchain.jadwal.aset);
  const p = H.potensi;
  const sptBadan = (B.onchain.spt || []).reduce((s, x) => s + Number(x.biaya_bunga || 0), 0);
  const spt26 = p.rinci.reduce((s, x) => s + Number(x.pph26_spt_rp || 0), 0);
  const seharusnya26 = p.rinci.reduce((s, x) => s + Number(x.pph26_seharusnya_rp || 0), 0);
  const baru = [
    { ...r.badan, cfm_spt: 0, cfm_petugas: p.total.potensi_badan_rp, potensi: p.total.potensi_badan_rp, kolektabilitas: "sedang" },
    { ...r.pph26, cfm_spt: spt26, cfm_petugas: seharusnya26, potensi: p.total.potensi_pph26_rp, kolektabilitas: "sedang" },
  ];
  const lain = B.analisis.jenis_pajak.filter((x) => !/^PPh (Badan|Pasal 26)$/.test(x.jenis));
  for (const b of baru) {
    const lama = B.analisis.jenis_pajak.find((x) => x.jenis === b.jenis);
    if (lama?.kolektabilitas) b.kolektabilitas = lama.kolektabilitas;
  }
  B.analisis.jenis_pajak = [...baru, ...lain];
  B.analisis.penjelasan_potensi =
    `PPh Badan: koreksi positif biaya bunga ${rupiah(p.total.koreksi_badan_rp)} ${sptBadan ? "menurut biaya bunga cfm. SPT" : "menurut bunga akrual klaim pinjaman dikali kurs pajak"}, ` +
    `dengan skenario pinjaman direkarakterisasi sebagai modal karena ${p.dasar_rekarakterisasi.length} indikasi berkeyakinan tinggi pada unsur substansi utang. ` +
    `cfm. SPT diisi 0 sebagai selisih pajak, bukan pajak terutang menurut SPT.\n\n` +
    `PPh Pasal 26: bunga yang dibayar ke alamat grup menurut alokasi on-chain ${rupiah(p.total.bayar_grup_rp)} dikali tarif, dikurangi PPh 26 cfm. SPT. Tarif P3B dan status SKD perlu diuji.` +
    (p.total.lain_ke_grup_rp ? ` Aliran lain ke grup di luar jadwal ${rupiah(p.total.lain_ke_grup_rp)} belum dihitung dan perlu dinilai sifatnya.` : "");
  gambarEditorJenis();
  tulisIsian($("#h-analisis"));
  $("[data-aksi=urungkan-isi]").hidden = false;
  berubah({ segera: true });
  pesan("Baris PPh Badan dan PPh Pasal 26 diisi dari hasil uji.");
}

function drafKesimpulan() {
  const id = B.profil.identitas;
  const rek = B.analisis.jenis_pajak;
  const tot = rek.reduce((s, r) => s + Number(r.potensi || 0), 0);
  const h = H.hasil;
  const kal = [
    `Berdasarkan penelitian atas data internal dan data on-chain publik, ${id.nama || "wajib pajak"} (NPWP ${id.npwp || "..."}) terindikasi ` +
    (h ? `memiliki pinjaman afiliasi berdenominasi ${B.onchain.jadwal.aset} yang perilakunya tidak sepenuhnya sejalan dengan utang: ${h.indikasi.filter((i) => i.keyakinan === "tinggi").length} dari ${h.indikasi.length} indikasi berkeyakinan tinggi.` : "memiliki risiko ketidakpatuhan sebagaimana diuraikan pada Bagian II."),
    `Potensi koreksi seluruh jenis pajak sebesar ${rupiah(tot)} (${rek.map((r) => `${r.jenis} ${rupiah(r.potensi)}`).join("; ")}).`,
    "Seluruh hasil olah data on-chain berstatus indikasi dan perlu dikonfirmasi dengan dokumen wajib pajak dalam pemeriksaan.",
  ];
  return kal.join(" ");
}

function gambarUsulan() {
  const h = H.hasil;
  const tinggi = h ? h.indikasi.filter((i) => i.keyakinan === "tinggi").length : 0;
  $("#saran-pkku").textContent = h
    ? `Saran: potensi pengujian PKKU ${tinggi ? "Ya" : "perlu ditimbang"}; ${tinggi} indikasi berkeyakinan tinggi menyentuh kewajaran utang afiliasi.`
    : "";
}

function bahanKka() {
  return { hasil: H.hasil, potensi: H.potensi, sidik: H.sidik, dibuat: new Date().toLocaleString("id-ID") };
}

function gambarKka() {
  $("#lembar").innerHTML = susunKka(B, bahanKka());
  const kurang = [];
  if (!B.profil.identitas.nama) kurang.push("identitas wajib pajak");
  if (kekuranganUji().length) kurang.push("data on-chain untuk uji");
  if (!B.analisis.jenis_pajak.length) kurang.push("variabel usulan pemeriksaan");
  if (!B.kesimpulan) kurang.push("kesimpulan");
  $("#peringatan-kka").hidden = !kurang.length;
  $("#peringatan-kka").textContent = kurang.length ? `Belum lengkap: ${kurang.join(", ")}. Bagian yang kosong ditandai di naskah.` : "";
}

async function unduhDoc() {
  const css = await (await fetch("gaya.css")).text();
  const potong = css.slice(css.indexOf("/* lembar KKA */"), css.indexOf("@media (max-width"));
  const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>KKA</title><style>body{font-family:Arial,sans-serif;font-size:11pt}${potong}</style></head><body><article class="lembar">${susunKka(B, bahanKka())}</article></body></html>`;
  unduh(namaBerkas("doc"), "﻿" + html, "application/msword");
}

function gambarPersetujuan() {
  const s = statusAlur();
  $("#sidik-kini").textContent = `sidik isi ${H.sidik.slice(0, 16)}…`;
  const tim = B.penugasan.tim;
  const orang = (p) => tim.find((t) => t.peran === p)?.nama || "belum ditunjuk";
  const baris = [
    { peran: "analis1", label: "Analis I", tindakan: [["paraf", "Paraf"]] },
    { peran: "analis2", label: "Analis II", tindakan: [["paraf", "Paraf"]] },
    { peran: "atasan", label: "Atasan langsung", tindakan: [["setuju", "Setujui"], ["kembalikan", "Kembalikan"]], syarat: s.ok.analis1 && s.ok.analis2 },
    { peran: "administrator", label: "Pejabat administrator", tindakan: [["mengetahui", "Mengetahui"]], syarat: s.ok.atasan },
  ];
  $("#alur").innerHTML = baris.map((b) => {
    const l = s[b.peran];
    const ok = s.ok[b.peran];
    const st = ok ? "ok" : l ? "basi" : b.peran === "atasan" && s.status === "dikembalikan" ? "kembali" : "";
    const ket = ok ? `${l.aksi === "paraf" ? "Diparaf" : l.aksi === "setuju" ? "Disetujui" : "Diketahui"} ${new Date(l.waktu).toLocaleString("id-ID")}`
      : l ? "Paraf kedaluwarsa karena isi berubah atau KKA dikembalikan; ulangi."
      : b.syarat === false ? "Menunggu tahap sebelumnya." : "Belum.";
    return `<li data-s="${st}"><span class="tanda"></span><div><span class="siapa">${b.label}</span> <span class="redup">${esc(orang(b.peran))}</span></div>
      <div class="ket">${esc(ket)}</div><div class="aksi">${b.tindakan.map(([k, lab]) => `<button class="tombol${k === "kembalikan" ? " bahaya" : ok ? "" : " utama"}" data-aksi="tindak" data-peran="${b.peran}" data-tindakan="${k}" ${b.syarat === false || (ok && k !== "kembalikan") ? "disabled" : ""}>${lab}</button>`).join("")}</div></li>`;
  }).join("");
  const log = B.persetujuan.log;
  $("#riwayat").innerHTML = log.length ? `<table class="baca"><thead><tr><th>Waktu</th><th>Peran</th><th>Nama</th><th>Tindakan</th><th>Catatan</th><th>Sidik</th></tr></thead><tbody>${
    log.slice().reverse().map((l) => `<tr><td>${new Date(l.waktu).toLocaleString("id-ID")}</td><td>${esc(PERAN_TTD.find((p) => p.kunci === l.peran)?.label || l.peran)}</td><td>${esc(l.nama)}</td><td>${esc(l.aksi)}</td><td>${esc(l.catatan)}</td><td class="hash">${esc(l.sidik.slice(0, 12))}…</td></tr>`).join("")}</tbody></table>` : `<p class="redup">Belum ada tindakan.</p>`;
  $("#keluaran-status").textContent = s.ok.atasan
    ? `KKA disetujui. Pilih bentuk keluaran lalu unduh barisnya untuk diunggah atau diteruskan sebagai usul pemeriksaan.`
    : "Keluaran tersedia setelah kedua analis memaraf dan atasan langsung menyetujui.";
  $("[data-aksi=unduh-usulan]").disabled = !s.ok.atasan;
}

function tindak(peran, aksi) {
  const catatan = $("#catatan-tindakan").value.trim();
  if (aksi === "kembalikan" && !catatan) { pesan("Tulis catatan alasan pengembalian dulu."); $("#catatan-tindakan").focus(); return; }
  if (!H.sidik || H.sidik.startsWith("tidak")) { pesan("Sidik isi tidak tersedia; buka halaman lewat https."); return; }
  const nama = B.penugasan.tim.find((t) => t.peran === peran)?.nama || "";
  B.persetujuan.log.push({ waktu: new Date().toISOString(), peran, nama, aksi, catatan, sidik: H.sidik });
  $("#catatan-tindakan").value = "";
  simpanOtomatis();
  segarkanUmum();
  gambarPersetujuan();
  pesan({ paraf: "Diparaf.", setuju: "KKA disetujui.", kembalikan: "KKA dikembalikan ke tim analis.", mengetahui: "Dicatat: pejabat administrator mengetahui." }[aksi]);
}

// ---------------------------------------------------------------------------
// Mulai

async function mulai() {
  await muatAturan();
  const otomatis = localStorage.getItem(KUNCI_OTOMATIS) === "ya";
  $("#simpan-otomatis").checked = otomatis;
  const draf = otomatis ? localStorage.getItem(KUNCI_DRAF) : null;
  if (draf) {
    try { gantiBerkas(JSON.parse(draf)); $("#catatan-simpan").textContent = "Draf terakhir dari peramban ini dibuka"; }
    catch { localStorage.removeItem(KUNCI_DRAF); }
  } else {
    $("#sambutan").hidden = false;
  }
  hitung();
  await hitungSidik();
  segarkanUmum();
  const awal = location.hash.slice(1);
  tampilkan($(`#h-${awal}`) ? awal : "penugasan");
}
mulai();

// Untuk pemeriksaan manual di konsol.
globalThis.telusurKka = { get berkas() { return B; }, get hasil() { return H; }, PARAMETER_BAWAAN, jadwalAngsuran };
