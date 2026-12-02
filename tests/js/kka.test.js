// Tes penyusun naskah KKA. Tanpa DOM dan tanpa jaringan.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { susunKka, barisUsulan, tautanTx } from "../../web/kka/js/kka.js";
import { uji, potensiKoreksi } from "../../web/kka/js/mesin.js";

const contoh = JSON.parse(readFileSync(new URL("../../web/kka/contoh/berkas-sintetis.json", import.meta.url)));
const aturan = JSON.parse(readFileSync(new URL("../../web/kka/aturan.json", import.meta.url)));

test("contoh berkas hanya memuat data sintetis", () => {
  assert.match(contoh.catatan, /SINTETIS/);
  assert.match(contoh.profil.identitas.nama, /fiktif/);
  for (const a of contoh.onchain.atribusi) assert.match(a.alamat, /^T_SINT_/);
});

test("naskah memuat seluruh bagian format KKA", () => {
  const d = { ...contoh.onchain };
  const hasil = uji(d);
  const html = susunKka(contoh, { hasil, potensi: potensiKoreksi(d, hasil, aturan), sidik: "abc", dibuat: "x" });
  for (const bagian of ["I. Profil WP", "A. Identitas Wajib Pajak", "B. Detail Usulan Pemeriksaan", "C. Penanggung Pajak (Lampiran V SPT)",
    "D. Pihak Terafiliasi (Lampiran 3A/3B SPT)", "E. Kegiatan Usaha", "II. Kriteria Penentuan WP", "1. CRM Pemeriksaan dan Pengawasan",
    "2. CRM Transfer Pricing", "B. Variabel Usulan Pemeriksaan", "Rekapitulasi", "C. Atensi Pemeriksaan Lainnya", "III. Ketertagihan",
    "IV. Kesimpulan dan Usulan", "Terdapat Potensi Pengujian PKKU", "Pejabat Administrator"]) {
    assert.ok(html.includes(bagian), `bagian hilang: ${bagian}`);
  }
  assert.ok(html.includes("Hasil olah data on-chain publik"));
});

test("isian pengguna di-escape", () => {
  const b = structuredClone(contoh);
  b.profil.identitas.nama = '<script>alert(1)</script>';
  assert.ok(!susunKka(b).includes("<script>"));
});

test("paraf kedaluwarsa bila sidik berubah", () => {
  const b = structuredClone(contoh);
  b.persetujuan.log = [{ waktu: "2026-12-02T00:00:00Z", peran: "analis1", aksi: "paraf", sidik: "lama" }];
  assert.match(susunKka(b, { sidik: "baru" }), /paraf kedaluwarsa/);
  assert.match(susunKka(b, { sidik: "lama" }), /diparaf 2026-12-02/);
});

test("baris usulan dan tautan penjelajah", () => {
  const r = barisUsulan(contoh, "abc", "DSPP kolaboratif");
  assert.equal(r.keluaran, "DSPP kolaboratif");
  assert.equal(r.sidik_kka, "abc");
  assert.match(tautanTx("a".repeat(64), "tron"), /tronscan/);
  assert.match(tautanTx("0x" + "a".repeat(64), "ethereum"), /etherscan/);
  assert.equal(tautanTx("T_SINT", "tron"), null);
});
