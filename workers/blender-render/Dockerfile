FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    BLENDER_BIN=/usr/bin/blender

RUN apt-get update && apt-get install -y --no-install-recommends blender \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /srv/worker
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py render_scene.py ./

RUN useradd --create-home --uid 10001 worker \
    && mkdir -p /tmp/xelvyq-renders \
    && chown -R worker:worker /srv/worker /tmp/xelvyq-renders
USER worker

EXPOSE 8080
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8080"]
