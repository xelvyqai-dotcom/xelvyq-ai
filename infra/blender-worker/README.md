# XELVYQ AI — Blender render worker (experimental)

This is a separate, containerized rendering service. It is intentionally not
hosted inside the Next.js/Vercel application: Blender needs a native runtime and
substantial CPU/RAM. The web app should call this service from a trusted server
route, never directly expose its API key to a browser.

## Included

- FastAPI health endpoint and authenticated render endpoint.
- Schema-validated primitive scene input (cube, sphere, cylinder, cone, torus,
  plane); no arbitrary Python, shell commands, or uploaded Blender scripts.
- Headless Blender render to PNG and/or GLB export.
- Object-count, transform, resolution, sample, output-size and execution-time
  limits.
- Non-root container user and per-request temporary directories.

## Run locally

Build and run with a strong random secret:

```sh
docker build -t xelvyq-blender-worker infra/blender-worker
docker run --rm -p 8080:8080 \
  -e BLENDER_WORKER_API_KEY="$(python -c 'import secrets; print(secrets.token_urlsafe(32))')" \
  xelvyq-blender-worker
```

Health check: `GET http://localhost:8080/health`.

Render request:

```sh
curl -X POST http://localhost:8080/v1/render \
  -H "Authorization: Bearer $BLENDER_WORKER_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"objects":[{"type":"cube","name":"Demo Cube"}],"format":"both"}'
```

The response contains base64-encoded PNG and GLB files. A production integration
should stream artifacts to private object storage and return short-lived,
authorized download URLs rather than persist large base64 payloads.

## Production deployment checklist

1. Deploy on a container host with Blender installed; do not run Blender inside
   Vercel serverless functions.
2. Set `BLENDER_WORKER_API_KEY` as a server-side secret in both services.
3. Restrict ingress to the XELVYQ backend, enforce TLS, and add per-user quotas.
4. Add a durable queue, concurrency limits, cancellation, job status, and
   private artifact storage before enabling public workloads.
5. Test resource limits and Blender version compatibility on the chosen host.

No paid hosting, public endpoint, or production secret is configured by this
repository change. The worker is a first implementation scaffold and must be
built and tested in a container before connecting it to customer traffic.
