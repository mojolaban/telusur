// Tes mesin uji pinjaman afiliasi. Data sintetis, tanpa jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { jadwalAngsuran, uji, aliranBulanan, siapkan, kursPada, potensiKoreksi, rangkumIndikasi, UNSUR } from "../../web/kka/js/mesin.js";

const fixture = JSON.parse(readFileSync(new URL("../fixture/pinjaman_sintetis.json", import.meta.url)));
const aturan = JSON.parse(readFileSync(new URL("../../web/kka/aturan.json", import.meta.url)));
const per = (h, nama) => h.indikasi.filter((i) => i.heuristik === nama);

test("jadwal: delapan bunga lalu pokok", () => {
  const j = jadwalAngsuran(fixture.jadwal);
  assert.equal(j.filter((a) => a.jenis === "bunga").length, 8);
  assert.equal(j.at(-1).jenis, "pokok");
  assert.equal(j.at(-1).jumlah, 20_000_000);
  assert.equal(j[0].jumlah, 600_000);
  assert.equal(j[0].jatuh, "2024-04-15");
});

test("jadwal: tanggal 31 dipotong ke akhir bulan", () => {
  const j = jadwalAngsuran({ ...fixture.jadwal, tanggal_cair: "2024-01-31", jatuh_tempo: "2024-12-31", pembayaran_per_tahun: 12 });
  assert.equal(j[0].jatuh, "2024-02-29");
});

test("pencairan cocok dan putar balik 30 persen", () => {
  const h = uji(fixture);
  const cair = per(h, "pencocokan_pencairan")[0];
  assert.equal(cair.keyakinan, "tinggi");
  assert.equal(cair.bukti.length, 1);
  const rb = per(h, "putar_balik_pasca_pencairan")[0];
  assert.match(rb.uraian, /30%/);
  assert.equal(rb.keyakinan, "tinggi");
});

test("status angsuran sama dengan prototipe awal", () => {
  const s = uji(fixture).jadwal.map((h) => h.status);
  assert.equal(s[3], "terlambat 103 hari");
  assert.equal(s[4], "terlambat 13 hari");
  assert.equal(s.at(-1), "tidak dibayar");
  assert.equal(s.filter((x) => x === "tepat waktu").length, 6);
});

test("sumber dana dari grup dan dana tak terdokumentasi", () => {
  const h = uji(fixture);
  assert.equal(h.jadwal[2].sumber_dana, "didanai grup");
  const unsur = new Set(per(h, "dana_grup_tak_terdokumentasi").map((i) => i.unsur));
  assert.ok(unsur.has(UNSUR.gagalBayar));
  assert.ok(unsur.has(UNSUR.dukungan));
  assert.equal(h.indikasi.length, 7);
});

test("setiap indikasi menyimpan heuristik, keyakinan, dan urut unsur", () => {
  const h = uji(fixture);
  let sebelum = 0;
  for (const i of h.indikasi) {
    assert.ok(i.heuristik);
    assert.ok(["tinggi", "sedang", "rendah"].includes(i.keyakinan));
    assert.ok(Array.isArray(i.bukti));
    const n = parseInt(i.unsur, 10);
    assert.ok(n >= sebelum);
    sebelum = n;
  }
});

test("aliran bulanan mengabaikan pihak lain", () => {
  const b = Object.fromEntries(aliranBulanan(siapkan(fixture)).map((r) => [r.bulan, r]));
  assert.equal(b["2024-02"], undefined);
  assert.equal(b["2024-01"].bersih_ke_entitas, 14_000_000);
});

test("tanggal uji membuat angsuran berikutnya belum jatuh tempo", () => {
  const h = uji({ ...fixture, tanggal_uji: "2025-06-30" });
  assert.equal(h.jadwal.at(-1).status, "belum jatuh tempo");
  assert.equal(per(h, "pelunasan_pokok").length, 0);
});

test("alamat EVM dicocokkan tanpa membedakan huruf", () => {
  const d = {
    atribusi: [
      { alamat: "0xABCDEFabcdefABCDEFabcdefABCDEFabcdef0001", peran: "entitas", tingkat: "terkonfirmasi" },
      { alamat: "0x1111111111111111111111111111111111111111", peran: "grup", tingkat: "mungkin" },
    ],
    jadwal: { ...fixture.jadwal, aset: "usdt" },
    transfer: [{ tx: "0xa", waktu: "2024-01-15T03:12:09Z", dari: "0x1111111111111111111111111111111111111111", ke: "0xabcdefabcdefabcdefabcdefabcdefabcdef0001", aset: "USDT", jumlah: 20000000 }],
  };
  assert.equal(per(uji(d), "pencocokan_pencairan")[0].keyakinan, "tinggi");
});

test("kurs pajak: baris terakhir yang sudah berlaku", () => {
  const k = [{ mulai: "2024-01-10", kurs: 15500 }, { mulai: "2024-01-17", kurs: 15600 }];
  assert.equal(kursPada(k, "2024-01-15"), 15500);
  assert.equal(kursPada(k, "2024-01-17T10:00:00Z"), 15600);
  assert.equal(kursPada(k, "2024-01-01"), null);
});

test("potensi koreksi memakai tarif dari aturan.json", () => {
  const data = { ...fixture, kurs: [{ mulai: "2024-01-01", kurs: 16000 }], spt: [{ tahun: 2024, biaya_bunga: 40_000_000_000, pph26_bunga: 0 }] };
  const h = uji(data);
  const p = potensiKoreksi(data, h, aturan);
  assert.equal(p.tarif.pph_badan.tarif, 0.22);
  const th24 = p.rinci.find((r) => r.tahun === "2024");
  assert.equal(th24.koreksi_badan_rp, 40_000_000_000);
  assert.equal(th24.sumber_dasar_badan, "cfm. SPT");
  assert.equal(th24.potensi_badan_rp, 8_800_000_000);
  const th25 = p.rinci.find((r) => r.tahun === "2025");
  assert.equal(th25.koreksi_badan_rp, 4 * 600_000 * 16000);
  // 2024: tiga angsuran bunga lunas; putar balik 6.000.000 dicatat terpisah
  assert.equal(th24.bayar_grup_rp, 1_800_000 * 16000);
  assert.equal(th24.lain_ke_grup_rp, 6_000_000 * 16000);
  assert.equal(th24.potensi_pph26_rp, Math.round(th24.bayar_grup_rp * 0.2));
  assert.deepEqual(p.kurs_kosong, []);
  const r = rangkumIndikasi(h, p, "USDT");
  assert.match(r.badan.modus, /round-tripping/);
});

test("potensi koreksi melaporkan tanggal tanpa kurs", () => {
  const p = potensiKoreksi({ ...fixture, kurs: [{ mulai: "2025-01-01", kurs: 16000 }] }, uji(fixture), aturan);
  assert.ok(p.kurs_kosong.includes("2024-04-15"));
});
