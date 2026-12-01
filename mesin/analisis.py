"""Heuristik penelusuran untuk transaksi model UTXO (Bitcoin).

Setiap fungsi mengembalikan kesimpulan beserta bukti (txid), nama heuristik, dan tingkat keyakinan.
"""
from __future__ import annotations

from collections import defaultdict

SAT = 100_000_000
BULAT = 1_000_000  # 0,01 BTC: nilai yang dianggap "bulat"


def btc(sat: int) -> float:
    return sat / SAT


def bulat(sat: int) -> bool:
    return sat % BULAT == 0


def arus_ke(txs: list[dict], pusat: str) -> list[dict]:
    """Transaksi yang mengirim dana ke alamat pusat dari pihak lain."""
    hasil = []
    for t in txs:
        pengirim = {a for a, _ in t["masuk"]}
        if pusat in pengirim:
            continue
        diterima = sum(v for a, v in t["keluar"] if a == pusat)
        if diterima:
            lain = [(a, v) for a, v in t["keluar"] if a != pusat]
            hasil.append({"tx": t, "pengirim": sorted(pengirim), "nilai": diterima, "lain": lain})
    return hasil


def kembalian(txs: list[dict], pusat: str) -> dict[str, dict]:
    """Heuristik kembalian pada transaksi masuk ke pusat.

    Bila pusat menerima nilai bulat dan keluaran lain tidak bulat, keluaran lain itu diduga kembalian
    milik pengirim. Keyakinan naik menjadi tinggi bila alamat kembalian itu kemudian membelanjakan dana
    ke pusat lagi (perilaku pengirim yang sama).
    """
    dugaan: dict[str, dict] = {}
    for a in arus_ke(txs, pusat):
        if not bulat(a["nilai"]):
            continue
        for alamat, v in a["lain"]:
            if not bulat(v):
                dugaan[alamat] = {"pemilik": a["pengirim"][0], "bukti": [a["tx"]["txid"]],
                                  "heuristik": "kembalian bernilai tidak bulat", "keyakinan": "sedang"}
    for a in arus_ke(txs, pusat):
        for p in a["pengirim"]:
            if p in dugaan:
                dugaan[p]["keyakinan"] = "tinggi"
                dugaan[p]["bukti"].append(a["tx"]["txid"])
                dugaan[p]["heuristik"] += "; dibelanjakan lagi ke alamat yang sama"
    return dugaan


def gugus_pengirim(txs: list[dict], pusat: str) -> dict[str, dict]:
    """Gabungkan pengirim dan alamat kembaliannya menjadi gugus, berantai sampai alamat asal."""
    kb = kembalian(txs, pusat)

    def akar(a: str) -> str:
        jalan = set()
        while a in kb and a not in jalan:
            jalan.add(a)
            a = kb[a]["pemilik"]
        return a

    gugus: dict[str, dict] = defaultdict(lambda: {"anggota": set(), "bukti": set(), "nilai": 0, "tx": 0})
    for a in arus_ke(txs, pusat):
        r = akar(a["pengirim"][0])
        g = gugus[r]
        g["anggota"].update(a["pengirim"])
        g["nilai"] += a["nilai"]
        g["tx"] += 1
        g["bukti"].add(a["tx"]["txid"])
    for alamat, d in kb.items():
        gugus[akar(alamat)]["anggota"].add(alamat)
    return {k: {**v, "anggota": sorted(v["anggota"]), "bukti": sorted(v["bukti"])} for k, v in gugus.items()}


def rantai_kupas(txs: list[dict], pusat: str, rasio_maks: float = 0.3) -> dict | None:
    """Deteksi rantai kupas (peel chain) dari alamat pusat.

    Ciri: transaksi berurutan dengan satu masukan dari pusat, dua keluaran, salah satunya kembali ke
    pusat sebagai sisa yang menjadi masukan transaksi berikutnya, dan bagian yang dikupas kecil
    dibanding sisa.
    """
    keluar = [t for t in txs if any(a == pusat for a, _ in t["masuk"])]
    keluar.sort(key=lambda t: t["waktu"])
    langkah = []
    for t in keluar:
        nilai_masuk = sum(v for a, v in t["masuk"] if a == pusat)
        sisa = sum(v for a, v in t["keluar"] if a == pusat)
        kupas = [(a, v) for a, v in t["keluar"] if a != pusat]
        if len(kupas) != 1:
            continue
        langkah.append({"txid": t["txid"], "waktu": t["waktu"], "masuk": nilai_masuk, "sisa": sisa,
                        "tujuan": kupas[0][0], "kupas": kupas[0][1],
                        "biaya": nilai_masuk - sisa - kupas[0][1],
                        "jumlah_masukan": len(t["masuk"])})
    if len(langkah) < 3:
        return None
    sambung = sum(1 for a, b in zip(langkah, langkah[1:]) if a["sisa"] == b["masuk"])
    kecil = sum(1 for s in langkah if s["sisa"] and s["kupas"] / (s["kupas"] + s["sisa"]) <= rasio_maks)
    return {
        "langkah": langkah,
        "jumlah": len(langkah),
        "tersambung": sambung,
        "mulai": langkah[0]["waktu"], "selesai": langkah[-1]["waktu"],
        "total_kupas": sum(s["kupas"] for s in langkah),
        "total_biaya": sum(s["biaya"] for s in langkah),
        "heuristik": "rantai kupas: sisa tiap transaksi menjadi masukan transaksi berikutnya",
        "keyakinan": "tinggi" if sambung >= len(langkah) - 2 and kecil >= len(langkah) // 2 else "sedang",
        "bukti": [s["txid"] for s in langkah],
    }


def agregasi_penerima(rantai: dict) -> list[dict]:
    """Kelompokkan hasil kupasan per alamat tujuan. Tujuan yang menerima berulang kali diduga alamat
    deposit di sebuah layanan (satu akun)."""
    per = defaultdict(lambda: {"nilai": 0, "kali": 0, "bukti": []})
    for s in rantai["langkah"]:
        p = per[s["tujuan"]]
        p["nilai"] += s["kupas"]
        p["kali"] += 1
        p["bukti"].append(s["txid"])
    hasil = []
    for alamat, p in per.items():
        hasil.append({"alamat": alamat, **p,
                      "heuristik": "penerima berulang dari rantai yang sama" if p["kali"] > 1 else "penerima tunggal",
                      "keyakinan": "sedang" if p["kali"] > 1 else "rendah",
                      "indikasi": "alamat deposit layanan (satu akun)" if p["kali"] > 1 else "belum diketahui"})
    return sorted(hasil, key=lambda x: -x["nilai"])


def ke_rupiah(sat: int, harga_usd: float, kurs: float) -> float:
    return btc(sat) * harga_usd * kurs
