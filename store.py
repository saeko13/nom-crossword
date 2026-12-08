import json
import os
import sqlite3
from contextlib import closing

DATA = os.getenv("DATA_DIR", "data")
PDF = os.path.join(DATA, "book.pdf")
FIELDS = ("page_number chapter_id method status reasons native_text ocr_text ocr_raw "
          "corrected_text confidence lang error approved").split()


def db():
    os.makedirs(DATA, exist_ok=True)
    con = sqlite3.connect(os.path.join(DATA, "book.db"), timeout=30)
    con.row_factory = sqlite3.Row
    con.execute(f"CREATE TABLE IF NOT EXISTS pages (page_number INTEGER PRIMARY KEY, {', '.join(FIELDS[1:])})")
    return con


def save(page: dict):
    with closing(db()) as con, con:
        con.execute(f"INSERT OR REPLACE INTO pages ({','.join(FIELDS)}) VALUES ({','.join('?' * len(FIELDS))})",
                    [json.dumps(page[f]) if f == "reasons" else page.get(f) for f in FIELDS])


def _out(row):
    p = dict(row)
    p["reasons"] = json.loads(p["reasons"])
    p["approved"] = bool(p["approved"])
    auto = p["ocr_text"] if p["method"] == "ocr" and p["ocr_text"] else p["native_text"]
    p["text"] = p["corrected_text"] if p["corrected_text"] is not None else auto
    return p


def get(n: int):
    with closing(db()) as con:
        row = con.execute("SELECT * FROM pages WHERE page_number=?", (n,)).fetchone()
    return _out(row) if row else None


def all_pages():
    with closing(db()) as con:
        return [_out(r) for r in con.execute("SELECT * FROM pages ORDER BY page_number")]


def clear():
    with closing(db()) as con, con:
        con.execute("DELETE FROM pages")
