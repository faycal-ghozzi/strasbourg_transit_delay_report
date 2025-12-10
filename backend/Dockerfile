# backend/Dockerfile
FROM python:3.11-slim

WORKDIR /app

# system deps (if any)
RUN apt-get update && apt-get install -y --no-install-recommends build-essential && rm -rf /var/lib/apt/lists/*

COPY app/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app/ /app/

# expect CSV files mounted at /data/csv
ENV CSV_DATA_DIR=/data/csv

EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
