// Pengambilan data on-chain langsung dari peramban (opsional).
//
// Hanya alamat publik yang dikirim ke penyedia; nama, NPWP, dan isian lain
// tidak pernah meninggalkan peramban. Kunci API hanya disimpan di memori
// halaman dan hilang saat halaman ditutup.
//
// Dokumentasi yang dibaca sebelum integrasi (2 Desember 2026):
// - TronGrid GET /v1/accounts/{address}/transactions/trc20: limit maks 200,
//   halaman berikut lewat meta.fingerprint, min/max_timestamp dalam milidetik,
//   kunci lewat header TRON-PRO-API-KEY. Tanpa kunci dibatasi ketat.
// - Etherscan API V2 module=account&action=tokentx: satu kunci untuk semua
//   chainid, tetapi paket gratis tidak mencakup semua jaringan dan dibatasi
//   panggilan per detik.

import { transferDariTronGrid, transferDariEtherscan } from "./impor.js";

export const USDT = {
  tron: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
  ethereum: "0xdac17f958d2ee523a2206206994597c13d831ec7",
};

const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ambilTron(alamat, { kunci, kontrak = USDT.tron, mulai, sampai, maksHalaman = 25, kabar = () => {} } = {}) {
  const hasil = [];
  let sidik = null;
  for (let h = 0; h < maksHalaman; h++) {
    const q = new URLSearchParams({ limit: "200", only_confirmed: "true", order_by: "block_timestamp,asc" });
    if (kontrak) q.set("contract_address", kontrak);
    if (mulai) q.set("min_timestamp", String(Date.parse(mulai + "T00:00:00Z")));
    if (sampai) q.set("max_timestamp", String(Date.parse(sampai + "T23:59:59Z")));
    if (sidik) q.set("fingerprint", sidik);
    const r = await fetch(`https://api.trongrid.io/v1/accounts/${encodeURIComponent(alamat)}/transactions/trc20?${q}`, {
      headers: kunci ? { "TRON-PRO-API-KEY": kunci } : {},
    });
    if (r.status === 429 || r.status === 403) throw new Error("TronGrid membatasi permintaan. Tunggu sebentar atau isi kunci API.");
    if (!r.ok) throw new Error(`TronGrid menjawab ${r.status}.`);
    const json = await r.json();
    hasil.push(...transferDariTronGrid(json));
    kabar(`${alamat.slice(0, 8)}…: ${hasil.length} transfer`);
    sidik = json?.meta?.fingerprint;
    if (!sidik) break;
    await jeda(kunci ? 120 : 600);
  }
  return hasil;
}

export async function ambilEtherscan(alamat, { kunci, chainid = 1, kontrak = USDT.ethereum, jaringan = "ethereum", kabar = () => {} } = {}) {
  if (!kunci) throw new Error("Etherscan V2 memerlukan kunci API.");
  const hasil = [];
  for (let page = 1; page <= 10; page++) {
    const q = new URLSearchParams({
      chainid: String(chainid), module: "account", action: "tokentx", address: alamat,
      page: String(page), offset: "1000", startblock: "0", endblock: "999999999", sort: "asc", apikey: kunci,
    });
    if (kontrak) q.set("contractaddress", kontrak);
    const r = await fetch(`https://api.etherscan.io/v2/api?${q}`);
    if (!r.ok) throw new Error(`Etherscan menjawab ${r.status}.`);
    const batch = transferDariEtherscan(await r.json(), jaringan);
    hasil.push(...batch);
    kabar(`${alamat.slice(0, 8)}…: ${hasil.length} transfer`);
    if (batch.length < 1000) break;
    await jeda(350);
  }
  return hasil;
}
