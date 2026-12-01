"""Adapter sumber data on-chain.

Semua adapter mengembalikan bentuk yang sama:
    {"txid", "waktu" (unix), "masuk": [[alamat, satoshi]], "keluar": [[alamat, satoshi]]}

Jaringan hanya dipakai di sini. Analisis dan tes bekerja dari berkas.
"""
from __future__ import annotations

import json
import os
import time
from pathlib import Path

CACHE = Path(__file__).resolve().parent.parent / "data" / "cache"
MEMPOOL = os.environ.get("MEMPOOL_API", "https://mempool.space/api")


def _get(url: str):
    import requests  # impor di sini agar tes tidak butuh jaringan

    for percobaan in range(4):
        r = requests.get(url, timeout=30)
        if r.status_code == 429:
            time.sleep(2 ** percobaan)
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError(f"batas laju tercapai: {url}")


def _ringkas_btc(tx: dict) -> dict:
    return {
        "txid": tx["txid"],
        "waktu": tx.get("status", {}).get("block_time"),
        "masuk": [[v["prevout"].get("scriptpubkey_address"), v["prevout"]["value"]] for v in tx["vin"] if v.get("prevout")],
        "keluar": [[o.get("scriptpubkey_address"), o["value"]] for o in tx["vout"]],
    }


def riwayat_btc(alamat: str, maks_halaman: int = 20) -> list[dict]:
    """Seluruh transaksi terkonfirmasi sebuah alamat Bitcoin dari mempool.space, dengan cache."""
    CACHE.mkdir(parents=True, exist_ok=True)
    berkas = CACHE / f"btc_{alamat}.json"
    if berkas.exists():
        return json.loads(berkas.read_text())
    hasil, terakhir = [], None
    for _ in range(maks_halaman):
        url = f"{MEMPOOL}/address/{alamat}/txs/chain" + (f"/{terakhir}" if terakhir else "")
        halaman = _get(url)
        if not halaman:
            break
        hasil += [_ringkas_btc(t) for t in halaman]
        terakhir = halaman[-1]["txid"]
        if len(halaman) < 25:
            break
        time.sleep(0.5)
    berkas.write_text(json.dumps(hasil))
    return hasil


def harga_historis(koin: str, waktu: int) -> float:
    """Harga USD dari DeFiLlama, mis. koin='coingecko:bitcoin'."""
    data = _get(f"https://coins.llama.fi/prices/historical/{waktu}/{koin}")
    return data["coins"][koin]["price"]
