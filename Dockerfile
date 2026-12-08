FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends tesseract-ocr tesseract-ocr-mon tesseract-ocr-eng && rm -rf /var/lib/apt/lists/*
RUN tesseract --list-langs | grep -qx mon && tesseract --list-langs | grep -qx eng
WORKDIR /srv
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app app
ENV DATA_DIR=/srv/data
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
