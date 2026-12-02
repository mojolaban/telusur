// Pembaca CSV dan penyesuai format ekspor penjelajah blok.
// Murni: tanpa DOM dan tanpa jaringan.

/** Baca CSV (pemisah koma, titik koma, atau tab; tanda kutip ganda). */
export function bacaCsv(teks) {
  const isi = String(teks).replace(/^﻿/, "");
  const barisPertama = isi.split(/\r?\n/, 1)[0] || "";
  const hitung = (c) => barisPertama.split(c).length;
  const pemisah = [",", ";", "\t"].reduce((a, b) => (hitung(b) > hitung(a) ? b : a), ",");
  const baris = [];
  let sel = "", rek = [], kutip = false;
  for (let i = 0; i < isi.length; i++) {
    const c = isi[i];
    if (kutip) {
      if (c === '"' && isi[i + 1] === '"') { sel += '"'; i++; }
      else if (c === '"') kutip = false;
      else sel += c;
    } else if (c === '"') kutip = true;
    else if (c === pemisah) { rek.push(sel); sel = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && isi[i + 1] === "\n") i++;
      rek.push(sel); sel = "";
      if (rek.some((x) => x.trim() !== "")) baris.push(rek);
      rek = [];
    } else sel += c;
  }
  rek.push(sel);
  if (rek.some((x) => x.trim() !== "")) baris.push(rek);
  if (!baris.length) return [];
  const kepala = baris[0].map((h) => h.trim());
  return baris.slice(1).map((r) => Object.fromEntries(kepala.map((h, i) => [h, (r[i] ?? "").trim()])));
}

export function tulisCsv(baris, kolom) {
  const kunci = kolom || [...new Set(baris.flatMap((r) => Object.keys(r)))];
  const sel = (v) => {
    const s = v == null ? "" : Array.isArray(v) ? v.join(";") : String(v);
    return /[",;\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [kunci.join(","), ...baris.map((r) => kunci.map((k) => sel(r[k])).join(","))].join("\n") + "\n";
}

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");

/** Cari nilai kolom berdasarkan daftar nama alternatif. */
function ambil(rek, nama) {
  const peta = new Map(Object.keys(rek).map((k) => [norm(k), k]));
  for (const n of nama) {
    const k = peta.get(norm(n));
    if (k !== undefined && rek[k] !== "") return rek[k];
  }
  return undefined;
}

/** Angka dari teks: "20,000,000", "20.000.000", "1.234,56", "1,234.56", "1e3". */
export function angka(v) {
  if (typeof v === "number") return v;
  if (v == null) return NaN;
  let s = String(v).trim().replace(/\s/g, "");
  const rupiah = /^-?Rp/i.test(s);
  s = s.replace(/Rp\.?/i, "");
  if (s === "") return NaN;
  if (rupiah && !s.includes(",")) s = s.replace(/\./g, "");
  const titik = s.lastIndexOf("."), koma = s.lastIndexOf(",");
  if (titik >= 0 && koma >= 0) {
    s = koma > titik ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
  } else if (koma >= 0) {
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
  } else if (titik >= 0 && /^-?\d{1,3}(\.\d{3}){2,}$/.test(s)) {
    s = s.replace(/\./g, "");
  }
  return Number(s);
}

/** Waktu ISO dari detik/milidetik Unix atau teks tanggal. */
export function waktuIso(v) {
  if (v == null || v === "") return "";
  const s = String(v).trim();
  if (/^\d{9,13}$/.test(s)) {
    const n = Number(s);
    return new Date(s.length > 10 ? n : n * 1000).toISOString().replace(".000Z", "Z");
  }
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(s)) return s.replace(" ", "T") + (s.length === 16 ? ":00Z" : "Z");
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? s : d.toISOString().replace(".000Z", "Z");
}

/** Alamat EVM dibandingkan tanpa membedakan huruf; alamat TRON/BTC apa adanya. */
export function alamat(a) {
  const s = String(a || "").trim();
  return /^0x[0-9a-fA-F]{40}$/.test(s) ? s.toLowerCase() : s;
}

const NAMA = {
  tx: ["tx", "txhash", "transaction hash", "hash", "transaction id", "transaction_id", "txid", "id transaksi"],
  blok: ["blok", "block", "blockno", "blocknumber", "block number", "block height"],
  waktu: ["waktu", "datetime (utc)", "datetime", "date time", "time", "time(utc)", "date", "timestamp", "unixtimestamp", "block_timestamp", "tanggal"],
  dari: ["dari", "from", "from address", "sender", "pengirim"],
  ke: ["ke", "to", "to address", "receiver", "penerima"],
  aset: ["aset", "tokensymbol", "token symbol", "token", "symbol", "asset", "currency"],
  jumlah: ["jumlah", "tokenvalue", "token value", "value", "amount", "quantity", "qty"],
  jaringan: ["jaringan", "network", "chain", "blockchain"],
};

/**
 * Ubah baris CSV dari templat Telusur, ekspor Etherscan, atau ekspor Tronscan
 * menjadi transfer baku. Mengembalikan { transfer, ditolak }.
 */
export function transferDariCsv(baris, opsi = {}) {
  const transfer = [], ditolak = [];
  baris.forEach((r, i) => {
    const t = {
      tx: ambil(r, NAMA.tx),
      blok: ambil(r, NAMA.blok),
      waktu: waktuIso(ambil(r, NAMA.waktu)),
      dari: alamat(ambil(r, NAMA.dari)),
      ke: alamat(ambil(r, NAMA.ke)),
      aset: (ambil(r, NAMA.aset) || opsi.aset || "").toUpperCase(),
      jumlah: angka(ambil(r, NAMA.jumlah)),
      jaringan: ambil(r, NAMA.jaringan) || opsi.jaringan || "",
    };
    t.blok = t.blok === undefined ? null : Number(angka(t.blok));
    const salah = [];
    if (!t.tx) salah.push("hash transaksi");
    if (!t.waktu) salah.push("waktu");
    if (!t.dari || !t.ke) salah.push("alamat");
    if (!Number.isFinite(t.jumlah)) salah.push("jumlah");
    if (!t.aset) salah.push("aset");
    if (salah.length) ditolak.push({ baris: i + 2, alasan: `kolom ${salah.join(", ")} kosong atau tak terbaca` });
    else transfer.push(t);
  });
  return { transfer, ditolak };
}

/** Respons TronGrid /v1/accounts/{alamat}/transactions/trc20 → transfer baku. */
export function transferDariTronGrid(json) {
  return (json?.data || []).map((d) => {
    const des = Number(d.token_info?.decimals ?? 6);
    return {
      tx: d.transaction_id,
      blok: null,
      waktu: waktuIso(d.block_timestamp),
      dari: d.from,
      ke: d.to,
      aset: String(d.token_info?.symbol || "").toUpperCase(),
      jumlah: Number(d.value) / 10 ** des,
      jaringan: "tron",
    };
  });
}

/** Respons Etherscan V2 action=tokentx → transfer baku. */
export function transferDariEtherscan(json, jaringan = "ethereum") {
  if (json && json.status === "0" && json.message !== "No transactions found") {
    throw new Error(typeof json.result === "string" ? json.result : json.message || "Etherscan menolak permintaan.");
  }
  return (Array.isArray(json?.result) ? json.result : []).map((d) => ({
    tx: d.hash,
    blok: Number(d.blockNumber),
    waktu: waktuIso(d.timeStamp),
    dari: alamat(d.from),
    ke: alamat(d.to),
    aset: String(d.tokenSymbol || "").toUpperCase(),
    jumlah: Number(d.value) / 10 ** Number(d.tokenDecimal || 0),
    jaringan,
  }));
}

/** Gabungkan transfer tanpa duplikat (hash + dari + ke + jumlah). */
export function gabungTransfer(lama, baru) {
  const kunci = (t) => `${t.tx}|${t.dari}|${t.ke}|${t.jumlah}`;
  const ada = new Set(lama.map(kunci));
  const tambah = baru.filter((t) => !ada.has(kunci(t)) && ada.add(kunci(t)));
  return { transfer: [...lama, ...tambah], ditambah: tambah.length, duplikat: baru.length - tambah.length };
}

/** Isi tabel dari CSV menurut definisi kolom {kunci, label, alias?}. */
export function tabelDariCsv(baris, kolom) {
  return baris.map((r) => Object.fromEntries(kolom.map((k) => {
    const v = ambil(r, [k.kunci, k.label, ...(k.alias || [])]);
    return [k.kunci, v === undefined ? "" : k.jenis === "angka" ? angka(v) : v];
  })));
}
