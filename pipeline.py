import fitz  # PyMuPDF
from PIL import Image

from . import store
from .ocr import DPI, run_ocr
from .text import assess, chapter_of, clean


def render(page, dpi=DPI) -> Image.Image:
    pix = page.get_pixmap(dpi=dpi, colorspace=fitz.csRGB, alpha=False)
    return Image.frombytes("RGB", (pix.width, pix.height), pix.samples)


def process_page(doc, number: int, force_ocr=False) -> dict:
    old = store.get(number) or {}
    rec = {"page_number": number, "chapter_id": chapter_of(number), "method": "normal", "status": "ok",
           "reasons": [], "native_text": "", "corrected_text": old.get("corrected_text"), "approved": 0}
    try:
        page = doc[number - 1]
        blocks = page.get_text("blocks", sort=True)
        native = "\n\n".join(b[4] for b in blocks if b[6] == 0)
        area = sum(abs(fitz.Rect(i["bbox"]) & page.rect) for i in page.get_image_info())
        rec["reasons"] = assess(native, min(1.0, area / abs(page.rect)))
        rec["native_text"] = clean(native)
        if rec["reasons"] or force_ocr:
            rec["method"] = "ocr"
            result = run_ocr(render(page), native)
            rec.update(ocr_raw=result["text"], ocr_text=clean(result["text"]),
                       lang=result["lang"], confidence=result["confidence"], status="needs_review")
    except Exception as e:
        rec.update(status="failed", error=f"{type(e).__name__}: {e}")
    store.save(rec)
    return store.get(number)
