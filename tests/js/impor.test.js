// Tes pembaca CSV dan penyesuai format penjelajah. Tanpa jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { bacaCsv, tulisCsv, angka, waktuIso, transferDariCsv, transferDariTronGrid, transferDariEtherscan, gabungTransfer, tabelDariCsv } from "../../web/kka/js/impor.js";

const baca = (n) => readFileSync(new URL(`../fixture/${n}`, import.meta.url), "utf8");

test("angka berbagai format", () => {
  assert.equal(angka("20,000,000"), 20000000);
  assert.equal(angka("20.000.000"), 20000000);
  assert.equal(angka("1.234,56"), 1234.56);
  assert.equal(angka("1,234.56"), 1234.56);
  assert.equal(angka("0,5"), 0.5);
  assert.equal(angka("Rp 1.500"), 1500);
  assert.equal(angka("Rp1.500,50"), 1500.5);
  assert.ok(Number.isNaN(angka("")));
});

test("waktu Unix detik dan milidetik", () => {
  assert.equal(waktuIso("1705288329"), "2024-01-15T03:12:09Z");
  assert.equal(waktuIso(1705288329000), "2024-01-15T03:12:09Z");
  assert.equal(waktuIso("2024-01-15 03:12:09"), "2024-01-15T03:12:09Z");
});

test("CSV dengan kutip, koma di dalam sel, dan titik koma", () => {
  const r = bacaCsv('a,b\n"1,5","x ""y"""\n');
  assert.deepEqual(r, [{ a: "1,5", b: 'x "y"' }]);
  assert.deepEqual(bacaCsv("a;b\n1;2\n"), [{ a: "1", b: "2" }]);
  assert.deepEqual(bacaCsv(tulisCsv([{ a: "1,5", b: ["x", "y"] }])), [{ a: "1,5", b: "x;y" }]);
});

test("ekspor Etherscan: baris tanpa hash ditolak, alamat jadi huruf kecil", () => {
  const { transfer, ditolak } = transferDariCsv(bacaCsv(baca("etherscan_ekspor_contoh.csv")), { jaringan: "ethereum" });
  assert.equal(transfer.length, 2);
  assert.equal(ditolak.length, 1);
  assert.equal(ditolak[0].baris, 4);
  assert.equal(transfer[0].jumlah, 20000000);
  assert.equal(transfer[0].ke, "0xabcdefabcdefabcdefabcdefabcdefabcdef0001");
  assert.equal(transfer[0].waktu, "2024-01-15T03:12:09Z");
  assert.equal(transfer[1].waktu, "2024-01-19T08:40:51Z");
});

test("ekspor Tronscan dengan titik koma dan angka gaya Indonesia", () => {
  const { transfer } = transferDariCsv(bacaCsv(baca("tronscan_ekspor_contoh.csv")), { jaringan: "tron" });
  assert.equal(transfer[0].jumlah, 600000);
  assert.equal(transfer[0].aset, "USDT");
  assert.equal(transfer[0].jaringan, "tron");
});

test("respons TronGrid dan Etherscan", () => {
  const t = transferDariTronGrid(JSON.parse(baca("trongrid_trc20_contoh.json")));
  assert.equal(t.length, 2);
  assert.equal(t[0].jumlah, 20000000);
  assert.equal(t[0].waktu, "2024-01-15T03:12:09Z");
  const e = transferDariEtherscan(JSON.parse(baca("etherscan_tokentx_contoh.json")));
  assert.equal(e[0].jumlah, 20000000);
  assert.equal(e[0].blok, 19000001);
  assert.throws(() => transferDariEtherscan({ status: "0", message: "NOTOK", result: "Invalid API Key" }), /Invalid API Key/);
  assert.deepEqual(transferDariEtherscan({ status: "0", message: "No transactions found", result: [] }), []);
});

test("gabung transfer tanpa duplikat", () => {
  const a = transferDariTronGrid(JSON.parse(baca("trongrid_trc20_contoh.json")));
  const g = gabungTransfer(a, a);
  assert.equal(g.ditambah, 0);
  assert.equal(g.duplikat, 2);
});

test("tabel dari CSV memakai label kolom", () => {
  const kolom = [{ kunci: "nama", label: "Nama" }, { kunci: "modal", label: "Jumlah Modal Disetor (Rp)", jenis: "angka" }];
  const r = tabelDariCsv(bacaCsv("Nama,Jumlah Modal Disetor (Rp)\nPT A,\"1.000.000\"\n"), kolom);
  assert.deepEqual(r, [{ nama: "PT A", modal: 1000000 }]);
});
