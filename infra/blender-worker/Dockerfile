FROM python:3.11-slim-bookworm

ENV DEBIAN_FRONTEND=noninteractive \
    PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    BLENDER_BIN=/usr/bin/blender

RUN apt-get update \
    && apt-get install -y --no-install-recommends blender ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv/blender-worker
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app.py render_scene.py ./
RUN useradd --create-home --uid 10001 worker \
    && mkdir -p /tmp/xelvyq-renders \
    && chown -R worker:worker /srv/blender-worker /tmp/xelvyq-renders
USER worker

EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=3)"
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
