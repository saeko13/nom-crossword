"""Tesseract wrapper. Needs the system binary AND language data."""
import os
import re
import shutil

import pytesseract
from PIL import Image

from .text import has_english

DPI = 300
if os.getenv("TESSERACT_CMD"):
    pytesseract.pytesseract.tesseract_cmd = os.environ["TESSERACT_CMD"]


def dependency_errors() -> list[str]:
    if not shutil.which(pytesseract.pytesseract.tesseract_cmd):
        return ["Tesseract executable not found. Install it (Ubuntu: apt install tesseract-ocr) "
                "or set TESSERACT_CMD to its full path."]
    try:
        langs = pytesseract.get_languages(config="")
    except Exception as e:
        return [f"Tesseract cannot run: {e}"]
    return [f"Missing language data '{l}'. Ubuntu: apt install tesseract-ocr-{l}"
            for l in ("mon", "eng") if l not in langs]


def _run(image: Image.Image, lang: str):
    d = pytesseract.image_to_data(image, lang=lang, output_type=pytesseract.Output.DICT, timeout=120)
    paragraphs, confs = {}, []
    for i, word in enumerate(d["text"]):
        if not word.strip() or float(d["conf"][i]) < 0:
            continue
        par = (d["block_num"][i], d["par_num"][i])
        paragraphs.setdefault(par, {}).setdefault(d["line_num"][i], []).append(word)
        confs.append(float(d["conf"][i]))
    text = "\n\n".join("\n".join(" ".join(w) for w in lines.values()) for lines in paragraphs.values())
    return {"text": text, "lang": lang, "confidence": round(sum(confs) / len(confs), 1) if confs else None}


def run_ocr(image: Image.Image, hint: str = "") -> dict:
    result = _run(image, "mon")
    if has_english(hint) or has_english(result["text"]) or (result["confidence"] or 0) < 60:
        both = _run(image, "mon+eng")
        if has_english(hint) or (both["confidence"] or 0) > (result["confidence"] or 0):
            result = both
    # English-only fallback: almost no Cyrillic on the page
    letters = [c for c in result["text"] if c.isalpha()]
    if letters and len(re.findall("[А-Яа-яЁёӨөҮү]", result["text"])) / len(letters) < 0.1:
        eng = _run(image, "eng")
        if (eng["confidence"] or 0) > (result["confidence"] or 0):
            result = eng
    if not result["text"].strip():
        raise RuntimeError("OCR returned no text")
    return result
