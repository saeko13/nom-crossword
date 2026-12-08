# Book OCR backend

## Run with Docker (recommended)
    docker build -t nom-ocr .
    docker run -p 8000:8000 -e ADMIN_TOKEN=choose-a-long-secret -v nom-data:/srv/data nom-ocr

## Run without Docker
pip does NOT install Tesseract or its language data. Install them first:
- Ubuntu/Debian: `sudo apt install tesseract-ocr tesseract-ocr-mon tesseract-ocr-eng`
- macOS: `brew install tesseract tesseract-lang`
- Windows: install Tesseract with Mongolian and English data, then set `TESSERACT_CMD` to tesseract.exe

Check that `tesseract --list-langs` shows `mon` and `eng`, then:

    pip install -r requirements.txt
    export ADMIN_TOKEN=choose-a-long-secret
    uvicorn app.main:app --workers 1
    python -m pytest

## Use
    curl -H "X-Admin-Token: $ADMIN_TOKEN" -F file=@10_niigem_sudlal.pdf localhost:8000/api/book/process
    curl -H "X-Admin-Token: $ADMIN_TOKEN" localhost:8000/api/book/status
    curl -H "X-Admin-Token: $ADMIN_TOKEN" localhost:8000/api/book/page/93

Review pages at http://localhost:8000/admin. `GET /api/book/chapter/{id}` returns only approved pages;
add `?approved_only=false` to preview all. Approval is needed for normal-extraction pages too.

## Notes
- Page numbers are PDF page numbers, starting at 1.
- OCR pages keep `native_text` too. If OCR is worse, copy the native text and fix only the garbled part.
- Retry keeps your corrected text but removes approval. Uploading a book again clears all records.
- A failed page has status `failed` and an error; use retry-ocr.
- Cleanup changes whitespace, soft hyphens and Unicode form only. Line-end hyphens are kept.
- Reading order on pages with columns or boxes should be checked by a person.
- The token is for a single administrator. Use HTTPS in deployment and do not expose it in the student frontend.
