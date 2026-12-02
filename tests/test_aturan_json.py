"""web/kka/aturan.json harus sama dengan tax_rules.yaml (sumber tunggal tarif)."""
import json
from pathlib import Path

from scripts.aturan_json import AKAR, bangun


def test_aturan_json_sinkron():
    berkas = json.loads((AKAR / "web" / "kka" / "aturan.json").read_text(encoding="utf-8"))
    assert berkas == bangun(), "jalankan: python scripts/aturan_json.py"
