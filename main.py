import os
import secrets
import shutil
import threading
from pathlib import Path

import fitz
from fastapi import APIRouter, BackgroundTasks, Depends, FastAPI, File, Header, HTTPException, Response, UploadFile
from fastapi.responses import FileResponse
from pydantic import BaseModel

from . import store
from .ocr import dependency_errors
from .pipeline import process_page
from .text import CHAPTERS


def admin(x_admin_token: str = Header("")):
    token = os.getenv("ADMIN_TOKEN")
    if not token:
        raise HTTPException(503, "Set the ADMIN_TOKEN environment variable")
    if not secrets.compare_digest(x_admin_token.encode(), token.encode()):
        raise HTTPException(401, "Invalid X-Admin-Token")


app = FastAPI(title="Nom Crossword book API")
api = APIRouter(prefix="/api/book", dependencies=[Depends(admin)])
busy = threading.Lock()   # run with ONE uvicorn worker
job = {"state": "idle", "done": 0, "total": 0, "error": None}


def require_ocr():
    if errors := dependency_errors():
        raise HTTPException(503, {"message": "OCR dependencies missing", "errors": errors})


def run_all():
    try:
        with fitz.open(store.PDF) as doc:
            job["total"] = len(doc)
            for n in range(1, len(doc) + 1):
                process_page(doc, n)
                job["done"] = n
        job["state"] = "finished"
    except Exception as e:
        job.update(state="failed", error=str(e))
    finally:
        busy.release()


@api.post("/process", status_code=202)
def process(tasks: BackgroundTasks, file: UploadFile = File(...)):
    require_ocr()
    if not busy.acquire(blocking=False):
        raise HTTPException(409, "Processing is already running")
    try:
        os.makedirs(store.DATA, exist_ok=True)
        tmp = store.PDF + ".tmp"
        with open(tmp, "wb") as out:
            shutil.copyfileobj(file.file, out)
        if os.path.getsize(tmp) > 50 * 1024 * 1024:
            raise HTTPException(413, "PDF is larger than 50 MB")
        try:
            with fitz.open(tmp, filetype="pdf") as doc:
                if doc.needs_pass or not len(doc):
                    raise ValueError("encrypted or empty")
        except Exception as e:
            raise HTTPException(400, f"Not a readable PDF: {e}")
        os.replace(tmp, store.PDF)
        store.clear()   # a new upload replaces the book, including corrections
        job.update(state="running", done=0, total=0, error=None)
        tasks.add_task(run_all)
    except BaseException:
        busy.release()
        raise
    return job


@api.get("/status")
def status():
    pages = store.all_pages()
    return {"job": job, "dependency_errors": dependency_errors(),
            "failed": [{"page": p["page_number"], "error": p["error"]} for p in pages if p["status"] == "failed"],
            "pages": [{k: p[k] for k in ("page_number", "method", "status", "confidence", "reasons", "approved")}
                      for p in pages]}


@api.get("/chapter/{chapter_id}")
def chapter(chapter_id: int, approved_only: bool = True):
    if chapter_id not in CHAPTERS:
        raise HTTPException(404, "Chapter must be 1-6")
    first, last = CHAPTERS[chapter_id]
    used = [p for p in store.all_pages()
            if p["chapter_id"] == chapter_id and (p["approved"] or not approved_only)]
    ready = {p["page_number"] for p in used}
    return {"chapter_id": chapter_id, "page_range": [first, last],
            "missing_or_unapproved": [n for n in range(first, last + 1) if n not in ready],
            "pages": [{k: p[k] for k in ("page_number", "text", "method", "confidence", "approved")} for p in used]}


def found(n: int):
    if page := store.get(n):
        return page
    raise HTTPException(404, "Page has not been processed")


@api.get("/page/{page_number}")
def page(page_number: int):
    return found(page_number)


class Correction(BaseModel):
    text: str
    approved: bool = False


@api.put("/page/{page_number}")
def correct(page_number: int, body: Correction):
    if not busy.acquire(blocking=False):
        raise HTTPException(409, "Wait until processing finishes")
    try:
        rec = found(page_number)
        rec.update(corrected_text=body.text, approved=int(body.approved))
        store.save(rec)
        return store.get(page_number)
    finally:
        busy.release()


@api.post("/page/{page_number}/retry-ocr")
def retry(page_number: int):
    require_ocr()
    found(page_number)
    if not busy.acquire(blocking=False):
        raise HTTPException(409, "Processing is already running")
    try:
        with fitz.open(store.PDF) as doc:
            return process_page(doc, page_number, force_ocr=True)
    finally:
        busy.release()


@api.get("/page/{page_number}/image")
def image(page_number: int):
    found(page_number)
    with fitz.open(store.PDF) as doc:
        return Response(doc[page_number - 1].get_pixmap(dpi=110).tobytes("png"), media_type="image/png")


app.include_router(api)


@app.get("/admin")
def admin_page():
    return FileResponse(Path(__file__).with_name("admin.html"))
