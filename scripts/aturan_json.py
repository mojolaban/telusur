"""Turunkan web/kka/aturan.json dari tax_rules.yaml.

tax_rules.yaml tetap satu-satunya sumber tarif dan dasar hukum. Berkas JSON ini
hanya salinan baca untuk peramban, dibuat ulang di CI sebelum situs tayang.
"""
import json
from pathlib import Path

import yaml

AKAR = Path(__file__).resolve().parent.parent


def bangun() -> dict:
    data = yaml.safe_load((AKAR / "tax_rules.yaml").read_text(encoding="utf-8"))
    return json.loads(json.dumps(data, default=str))


if __name__ == "__main__":
    tujuan = AKAR / "web" / "kka" / "aturan.json"
    tujuan.write_text(json.dumps(bangun(), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"ditulis {tujuan.relative_to(AKAR)}")
