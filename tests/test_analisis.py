import json
from pathlib import Path

from mesin import analisis as A

FX = Path(__file__).parent / "fixture"
KASUS = json.loads((FX / "btc_peretasan_indodax_2024.json").read_text())
PUSAT = KASUS["alamat_pusat"]
TXS = KASUS["transaksi"]
INDODAX = "1JUToCyRL5UwgeucjnFAagKs4v1YqhjT1d"


def test_total_masuk_sesuai_laporan_publik():
    # Peneliti keamanan melaporkan 25,01 BTC
    assert sum(a["nilai"] for a in A.arus_ke(TXS, PUSAT)) == 2_501_000_000


def test_kembalian_dibelanjakan_lagi_berkeyakinan_tinggi():
    kb = A.kembalian(TXS, PUSAT)
    assert kb["bc1quf4e9c42l95f70kva9jzks53uuhwz7tsdshh5u"]["keyakinan"] == "tinggi"
    assert kb["bc1quf4e9c42l95f70kva9jzks53uuhwz7tsdshh5u"]["pemilik"] == INDODAX


def test_gugus_indodax_mencakup_rantai_kembalian():
    g = A.gugus_pengirim(TXS, PUSAT)
    assert INDODAX in g
    assert "bc1qfdmhkkgftdc3xy3dcvsqqg2h0kp282gu5jh0uq" in g[INDODAX]["anggota"]
    assert g[INDODAX]["nilai"] == 2_500_000_000


def test_rantai_kupas_tersambung_dan_seimbang():
    r = A.rantai_kupas(TXS, PUSAT)
    assert r["jumlah"] == 16
    assert r["tersambung"] == 15
    assert r["keyakinan"] == "tinggi"
    assert r["total_kupas"] + r["total_biaya"] == 2_501_000_000


def test_penerima_berulang():
    p = {x["alamat"]: x for x in A.agregasi_penerima(A.rantai_kupas(TXS, PUSAT))}
    assert p["bc1qn2znh3zmv53glt6stgps8s34yyc576lvnj8y64"]["kali"] == 4
    assert p["bc1qgup2rnhscpcvwv4n237aj888qtdvwehpm2ummy"]["kali"] == 4
    assert len(p) == 10
