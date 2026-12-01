"""Bangun berkas data untuk antarmuka: web/data/kasus.js

Pemakaian:
    python -m mesin.bangun              # dari data/sumber (tanpa jaringan)
    python -m mesin.bangun --ambil      # ambil ulang dari mempool.space lebih dulu
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from . import analisis as A

AKAR = Path(__file__).resolve().parent.parent
SUMBER = AKAR / "data" / "sumber"
WIB = timezone(timedelta(hours=7))


def wib(t: int) -> str:
    return datetime.fromtimestamp(t, WIB).strftime("%Y-%m-%d %H:%M")


def angka(x: float, d: int = 2) -> str:
    return f"{x:,.{d}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def pendek(a: str) -> str:
    return a[:6] + "…" + a[-4:]


def kasus_indodax(kasus: dict, acuan: dict) -> dict:
    pusat = kasus["alamat_pusat"]
    txs = kasus["transaksi"]
    label = {l["alamat"]: l for l in acuan["label"]}
    h_masuk, h_keluar = acuan["harga_btc_usd"]
    k_masuk, k_keluar = acuan["kurs_usd_idr"]

    gugus = A.gugus_pengirim(txs, pusat)
    kb = A.kembalian(txs, pusat)
    rantai = A.rantai_kupas(txs, pusat)
    penerima = A.agregasi_penerima(rantai)
    masuk_total = sum(g["nilai"] for g in gugus.values())

    # ---------- simpul dan sisi ----------
    simpul, sisi, kombo = [], [], []

    def tambah(id_, **kw):
        simpul.append({"id": id_, **kw})

    for akar, g in sorted(gugus.items(), key=lambda x: -x[1]["nilai"]):
        lb = label.get(akar)
        kid = "G_" + akar[:8]
        kombo.append({"id": kid, "nama": lb["nama"] if lb else "Pengirim " + pendek(akar),
                      "jenis": lb["jenis"] if lb else "tak_berlabel", "anggota": g["anggota"],
                      "heuristik": "alamat asal dan alamat kembaliannya", "bukti": g["bukti"],
                      "keyakinan": "tinggi" if len(g["anggota"]) > 2 else "sedang"})
        for a in g["anggota"]:
            info = kb.get(a)
            tambah(a, label=pendek(a), alamat=a, jenis=lb["jenis"] if lb else "tak_berlabel",
                   kombo=kid, peran="asal" if a == akar else "kembalian",
                   keyakinan=(info or {}).get("keyakinan", "tinggi" if a == akar else "sedang"),
                   dasar=(info or {}).get("heuristik", lb["dasar"] if lb else "alamat pengirim"))
    # sisi masuk per transaksi
    for a in A.arus_ke(txs, pusat):
        t = a["tx"]
        sisi.append({"dari": a["pengirim"][0], "ke": pusat, "sat": a["nilai"], "txid": t["txid"],
                     "waktu": t["waktu"], "jenis": "masuk"})

    lp = label[pusat]
    tambah(pusat, label=lp["nama"], alamat=pusat, jenis="peretas", keyakinan="tinggi", dasar=lp["dasar"])

    kombo.append({"id": "K_RANTAI", "nama": f"Rantai kupas, {rantai['jumlah']} transaksi", "jenis": "rantai",
                  "anggota": ["T_" + s["txid"] for s in rantai["langkah"]],
                  "heuristik": rantai["heuristik"], "bukti": rantai["bukti"], "keyakinan": rantai["keyakinan"]})
    for i, s in enumerate(rantai["langkah"]):
        tambah("T_" + s["txid"], label=f"Langkah {i + 1}", txid=s["txid"], jenis="transaksi", kombo="K_RANTAI",
               urutan=i, waktu=s["waktu"], keyakinan=rantai["keyakinan"], dasar=rantai["heuristik"],
               masukan=s["jumlah_masukan"])
        sisi.append({"dari": pusat if i == 0 else "T_" + rantai["langkah"][i - 1]["txid"], "ke": "T_" + s["txid"],
                     "sat": s["masuk"], "txid": s["txid"], "waktu": s["waktu"], "jenis": "sisa"})
        sisi.append({"dari": "T_" + s["txid"], "ke": s["tujuan"], "sat": s["kupas"], "txid": s["txid"],
                     "waktu": s["waktu"], "jenis": "kupas"})
    for p in penerima:
        tambah(p["alamat"], label=pendek(p["alamat"]), alamat=p["alamat"],
               jenis="penerima_berulang" if p["kali"] > 1 else "tak_berlabel",
               keyakinan=p["keyakinan"], dasar=p["heuristik"], kali=p["kali"], sat=p["nilai"])

    # nilai per simpul (untuk ukuran)
    for s in simpul:
        if "sat" not in s:
            s["sat"] = sum(e["sat"] for e in sisi if e["dari"] == s["id"] and e["jenis"] != "sisa") or \
                       sum(e["sat"] for e in sisi if e["ke"] == s["id"])

    # ---------- angka ringkasan ----------
    rp_masuk = A.ke_rupiah(masuk_total, h_masuk["harga"], k_masuk["kurs"])
    rp_keluar = A.ke_rupiah(rantai["total_kupas"], h_keluar["harga"], k_keluar["kurs"])
    berulang = [p for p in penerima if p["kali"] > 1]
    indodax = max(gugus.values(), key=lambda g: g["nilai"])
    temuan = [
        {"kode": "T1", "judul": "Dana keluar dari dompet panas Indodax",
         "isi": f"{angka(A.btc(indodax['nilai']))} BTC dalam {indodax['tx']} transaksi bernilai bulat (1, 3, dan 10 BTC) "
                f"pada 11 September 2024 pukul {wib(min(e['waktu'] for e in sisi if e['jenis']=='masuk'))[11:].replace(':','.')} "
                f"sampai {wib(max(e['waktu'] for e in sisi if e['jenis']=='masuk'))[11:].replace(':','.')} WIB. "
                f"Nilainya sekitar Rp {angka(A.ke_rupiah(indodax['nilai'], h_masuk['harga'], k_masuk['kurs'])/1e9)} miliar.",
         "heuristik": "label publik dan pola penarikan bernilai bulat", "keyakinan": "sedang", "bukti": indodax["bukti"]},
        {"kode": "T2", "judul": f"{len(indodax['anggota'])} alamat dikenali sebagai satu pengirim",
         "isi": "Alamat kembalian dari penarikan dipakai lagi untuk penarikan berikutnya ke alamat yang sama. "
                "Ini memperluas daftar alamat dompet Indodax yang diketahui.",
         "heuristik": "kembalian bernilai tidak bulat, dibelanjakan lagi", "keyakinan": "tinggi",
         "bukti": sorted({b for a in indodax["anggota"] if a in kb for b in kb[a]["bukti"]})},
        {"kode": "T3", "judul": "Dana diam 44 hari, lalu dipecah dalam 76 menit",
         "isi": f"25 Oktober 2024: {rantai['jumlah']} transaksi berantai menyebar {angka(A.btc(rantai['total_kupas']), 3)} BTC "
                f"ke {len(penerima)} alamat. Biaya jaringan total {angka(rantai['total_biaya'], 0)} satoshi.",
         "heuristik": rantai["heuristik"], "keyakinan": rantai["keyakinan"], "bukti": rantai["bukti"]},
        {"kode": "T4", "judul": f"{len(berulang)} alamat menerima berulang kali",
         "isi": "; ".join(f"{pendek(p['alamat'])} menerima {p['kali']} kali, {angka(A.btc(p['nilai']))} BTC" for p in berulang)
                + ". Pola ini khas alamat deposit milik satu akun di sebuah layanan; pemilik akunnya dapat diminta ke layanan itu.",
         "heuristik": "penerima berulang dari rantai yang sama", "keyakinan": "sedang",
         "bukti": [b for p in berulang for b in p["bukti"]]},
    ]
    return {
        "id": "indodax-2024", "nama": "Peretasan dompet Indodax, Bitcoin", "data": "nyata",
        "pusat": pusat, "simpul": simpul, "sisi": sisi, "kombo": kombo,
        "transaksi": [{"txid": t["txid"], "waktu": t["waktu"], "wib": wib(t["waktu"]),
                       "masuk": t["masuk"], "keluar": t["keluar"]} for t in txs],
        "penerima": penerima, "temuan": temuan,
        "ringkasan": {
            "btc_masuk": A.btc(masuk_total), "btc_kupas": A.btc(rantai["total_kupas"]),
            "rp_masuk": rp_masuk, "rp_keluar": rp_keluar,
            "jumlah_tx": len(txs), "jumlah_penerima": len(penerima), "alamat_indodax": len(indodax["anggota"]),
            "mulai": wib(min(t["waktu"] for t in txs)), "selesai": wib(max(t["waktu"] for t in txs)),
            "harga": [h_masuk, h_keluar], "kurs": [k_masuk, k_keluar],
        },
        "sumber": kasus["sumber"], "catatan": kasus["keterangan"],
    }


def pasar(acuan: dict) -> dict:
    p = acuan["pasar"]
    tr = {x["bulan"]: x for x in p["transaksi_ojk"]}
    kum = p["pph22_kumulatif_djp"]
    selang = []
    for a, b in zip(kum, kum[1:]):
        bulan = []
        y, m = map(int, a["posisi"].split("-"))
        while True:
            m += 1
            if m > 12:
                y, m = y + 1, 1
            k = f"{y}-{m:02d}"
            bulan.append(k)
            if k == b["posisi"]:
                break
        nilai = [tr[k]["nilai"] for k in bulan if k in tr]
        lengkap = len(nilai) == len(bulan)
        naik = round(b["nilai"] - a["nilai"], 2)
        selang.append({"dari": a["posisi"], "sampai": b["posisi"], "bulan": bulan,
                       "kenaikan_pph22": naik, "transaksi": round(sum(nilai), 2) if lengkap else None,
                       "semestinya": round(sum(nilai) * 0.0021, 3) if lengkap else None,
                       "rasio": round(naik / (sum(nilai) * 0.0021), 2) if lengkap and nilai else None})
    return {"transaksi_ojk": p["transaksi_ojk"], "pph22_kumulatif_djp": kum, "selang": selang,
            "keterangan": p["keterangan"]}


def bangun(ambil: bool = False) -> dict:
    kasus = json.loads((SUMBER / "btc_peretasan_indodax_2024.json").read_text())
    acuan = json.loads((SUMBER / "acuan.json").read_text())
    if ambil:
        from .ambil import riwayat_btc
        kasus["transaksi"] = riwayat_btc(kasus["alamat_pusat"])
    import yaml
    aturan = yaml.safe_load((AKAR / "tax_rules.yaml").read_text())
    for a in aturan["aturan"]:
        for k in ("berlaku_mulai", "berlaku_sampai"):
            if a.get(k) is not None:
                a[k] = str(a[k])
    data = {"dibangun": datetime.now(WIB).strftime("%Y-%m-%d %H:%M WIB"),
            "kasus": [kasus_indodax(kasus, acuan)], "pasar": pasar(acuan), "aturan": aturan["aturan"]}
    keluar = AKAR / "web" / "data"
    keluar.mkdir(parents=True, exist_ok=True)
    (keluar / "kasus.js").write_text("window.TELUSUR=" + json.dumps(data, ensure_ascii=False) + ";\n")
    (keluar / "kasus.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    return data


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--ambil", action="store_true")
    d = bangun(ap.parse_args().ambil)
    r = d["kasus"][0]["ringkasan"]
    print(f"{d['kasus'][0]['nama']}: {r['btc_masuk']:.2f} BTC masuk, {r['btc_kupas']:.4f} BTC dikupas, "
          f"{r['jumlah_penerima']} penerima, Rp {r['rp_masuk']/1e9:.2f} M")
