# XELVYQ Blender Render Worker (MVP)

A separately deployable, containerized Blender worker for rendering a still preview from an exported GLB scene. It is intentionally separate from the Next.js/Vercel web app: Blender is a native system dependency and should run in a container worker, not inside a normal web request function.

## Endpoints

- `GET /health` — liveness check.
- `POST /v1/render/glb` — multipart field `file` containing a `.glb`; requires `X-Worker-Key`; returns a PNG preview.

## Local run

```sh
cd workers/blender-render
docker build -t xelvyq-blender-render .
docker run --rm -p 8080:8080 -e WORKER_API_KEY='replace-with-a-long-random-secret' xelvyq-blender-render
```

Example request:

```sh
curl -f -X POST http://localhost:8080/v1/render/glb \
  -H 'X-Worker-Key: replace-with-a-long-random-secret' \
  -F 'file=@scene.glb' --output preview.png
```

## MVP safety and limits

- Runs as a non-root Linux user.
- Uses Blender factory startup and disables blend-file auto-execution.
- Accepts GLB only; does not accept arbitrary Python, blend files, URLs, or shell commands.
- Upload limit: 30 MiB. Render timeout: 120 seconds.
- Temporary inputs and outputs are deleted after each request.
- API key must be a high-entropy secret supplied through the deployment environment; never commit it.
- Do not expose this worker directly to browsers. Call it through an authenticated application server that verifies the signed-in user, applies quotas, and keeps the worker key server-side.

## Production integration still required

This worker is an MVP render primitive, not yet a complete cloud rendering platform. Before connecting it to customer-facing Creative Studio, add a durable job queue and status store, user-level authorization and quotas, object storage for outputs, request rate limits, resource limits at the container host, structured monitoring, and a server-side proxy route in the web app. Deploying the worker requires a container-capable host and its own environment secret; no paid infrastructure is provisioned by this repository change.
