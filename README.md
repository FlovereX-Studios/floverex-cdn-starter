# FlovereX CDN Starter

Deploy your own branded CDN endpoint on Vercel using Vercel Blob + Next.js proxy routes.

## Features

- Blob proxy endpoint via `/api/files/[...path]`
- CDN-host rewrites in `middleware.ts`
- Upload endpoint at `/api/upload` (supports optional API key)
- Health endpoint at `/api/health/cdn`

## How domain proxying works

Yes - this starter proxies through your CDN domain (for example `cdn.floverex.dev`).

When a request hits your configured CDN host:

- `/` rewrites to `/cdn`
- any non-API file path (example `/videos/intro.mp4`) rewrites to `/api/files/videos/intro.mp4`
- `/api/files/...` then fetches the file from your Vercel Blob host and streams it back

That means users consume files from your branded domain, while storage stays in Vercel Blob.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/FlovereX-Studios/floverex-cdn-starter&project-name=my-cdn&repository-name=my-cdn)

## Quick start

1. Clone or fork this repo
2. Install dependencies: `npm install`
3. Configure env vars from `.env.example`
4. Deploy to Vercel
5. Attach your custom domain
6. Set environment variables in Vercel
7. Test uploads and browsing

## Detailed setup guide

### 1. Clone and run locally

```bash
git clone https://github.com/FlovereX-Studios/floverex-cdn-starter.git
cd cdn-starter
npm install
npm run dev
```

Visit `http://localhost:3000` to see the landing page.

### 2. Create Vercel Blob storage

1. Go to [vercel.com/dashboard](https://vercel.com/dashboard)
2. Click your project (or create one)
3. Go to **Storage** tab
4. Click **Create** → **Blob**
5. Name it (e.g., `cdn-storage`) and confirm
6. Copy the `BLOB_READ_WRITE_TOKEN` (keep this secret!)

### 3. Get Blob host from uploaded file

1. In your Vercel project **Settings** → **Environment Variables**, temporarily add:
   - `BLOB_READ_WRITE_TOKEN=<paste_token_from_step_2>`

2. Deploy and upload a test file to Blob (or run locally with the token set)

3. The response will include a URL like:
   ```
   https://abc123xyz.public.blob.vercel-storage.com/test.txt
   ```

4. Extract the hostname: `abc123xyz.public.blob.vercel-storage.com`

### 4. Set up environment variables in Vercel

In your Vercel project **Settings** → **Environment Variables**, add:

- `BLOB_READ_WRITE_TOKEN`: from step 2
- `VERCEL_BLOB_PUBLIC_HOST`: hostname from step 3 (e.g., `abc123xyz.public.blob.vercel-storage.com`)
- `CDN_PUBLIC_ORIGIN`: your CDN domain (e.g., `https://cdn.example.com`)
- `CDN_API_KEY`: a strong random string (use `openssl rand -hex 32` to generate)

Optional:
- `CDN_HOSTS`: if auto-detection fails, set to your CDN domain (e.g., `cdn.example.com`)

### 5. Deploy to Vercel

```bash
# If you cloned, push to your own repo first
git push origin main

# Then deploy (Vercel auto-deploys from GitHub)
# Or use: vercel deploy
```

### 6. Attach custom domain

1. In Vercel project **Domains**, click **Add Domain**
2. Enter your CDN domain (e.g., `cdn.example.com`)
3. Follow DNS setup (add CNAME record to your domain registrar)
4. Wait for DNS to propagate (5-30 minutes)

### 7. Test it works

```bash
# Health check
curl https://cdn.example.com/api/health/cdn \
  -H "x-cdn-api-key: your_api_key"

# Upload a test file
curl -X POST https://cdn.example.com/api/upload \
  -H "x-cdn-api-key: your_api_key" \
  -F "file=@test.mp4" \
  -F "filename=test.mp4"

# Access via browser
# https://cdn.example.com/test.mp4
```

8. Visit `/admin` to browse your uploads (requires API key)

## Required environment variables

- `BLOB_READ_WRITE_TOKEN`
- `VERCEL_BLOB_PUBLIC_HOST`
- `CDN_PUBLIC_ORIGIN`
- `CDN_API_KEY` (required to protect /api/upload from abuse)

## Optional environment variables

- `VERCEL_BLOB_PUBLIC_HOSTS` (comma-separated allowlist)
- `CDN_HEALTHCHECK_OBJECT_PATH`
- `CDN_HOSTS` (comma-separated hostnames treated as CDN hosts)

If `CDN_HOSTS` is not set, middleware auto-detects host from `CDN_PUBLIC_ORIGIN`.

## Where to add your files

Files are uploaded via the `/api/upload` endpoint.

**Recommended:** Always set `CDN_API_KEY` in your env vars to protect uploads:

```bash
CDN_API_KEY=your_secret_key
```

### Upload via API (programmatic only)

```bash
curl -X POST https://cdn.yourdomain.com/api/upload \
  -H "x-cdn-api-key: your_secret_key" \
  -F "file=@myfile.mp4" \
  -F "filename=videos/myfile.mp4"
```

### From your app (JavaScript)

```javascript
const formData = new FormData();
formData.append("file", fileInput.files[0]);
formData.append("filename", "videos/myfile.mp4"); // optional

const response = await fetch("https://cdn.yourdomain.com/api/upload", {
  method: "POST",
  headers: {
    "x-cdn-api-key": "your_secret_key",
  },
  body: formData,
});

const data = await response.json();
console.log(data.url); // Your public CDN URL
```

## Upload API details

`POST /api/upload` with `multipart/form-data`:

- `file`: file binary (required)
- `filename`: object path (optional, auto-generated if omitted)

If `CDN_API_KEY` is set, provide either:

- header `x-cdn-api-key: <key>`
- or `Authorization: Bearer <key>`

Max file size: **500MB**

## API Reference

### POST /api/upload

Upload a file to the CDN.

**Headers:**
- `x-cdn-api-key` or `Authorization: Bearer <key>` (required if `CDN_API_KEY` is set)

**Body (multipart/form-data):**
- `file` (required): file binary
- `filename` (optional): custom path (e.g., `videos/intro.mp4`)

**Response:**
```json
{
  "success": true,
  "url": "https://cdn.yourdomain.com/videos/intro.mp4",
  "proxyUrl": "/api/files/abc.public.blob.vercel-storage.com/videos/intro.mp4",
  "blobUrl": "https://abc.public.blob.vercel-storage.com/videos/intro.mp4",
  "pathname": "videos/intro.mp4"
}
```

**Errors:**
- `401 Unauthorized` — Invalid or missing API key
- `400 Bad Request` — No file, invalid filename, or file too large (>500MB)
- `500 Internal Server Error` — Upload or URL conversion failed

---

### GET /api/admin/files

List all uploaded files (admin only).

**Headers:**
- `x-cdn-api-key` or `Authorization: Bearer <key>` (required)

**Response:**
```json
{
  "files": [
    {
      "pathname": "videos/intro.mp4",
      "size": 52428800,
      "uploadedAt": "2025-04-06T12:34:56.000Z",
      "url": "https://cdn.yourdomain.com/videos/intro.mp4"
    }
  ],
  "total": 1
}
```

**Errors:**
- `401 Unauthorized` — Invalid or missing API key
- `500 Internal Server Error` — Failed to list files

---

### GET /api/health/cdn

Check CDN health and connectivity.

**Headers:**
- `x-cdn-api-key` or `Authorization: Bearer <key>` (required if `CDN_API_KEY` is set)

**Response (200 OK):**
```json
{
  "healthy": true,
  "timestamp": "2025-04-06T12:34:56.000Z",
  "target": {
    "blobHost": "abc.public.blob.vercel-storage.com",
    "cdnOrigin": "https://cdn.yourdomain.com",
    "objectPath": "health/ping.txt"
  },
  "checks": {
    "blobDirect": {
      "ok": true,
      "status": 200,
      "elapsedMs": 45
    },
    "cdnViaProxy": {
      "ok": true,
      "status": 200,
      "elapsedMs": 52,
      "proxiedBy": "floverex-blob-proxy"
    }
  },
  "notes": {
    "expectedProxyHeader": "x-proxied-by: floverex-blob-proxy",
    "proxyHeaderSeen": true
  }
}
```

**Errors:**
- `401 Unauthorized` — Invalid API key (if required)
- `500 Service Unavailable` — Blob or proxy connectivity issue

---

### GET /api/files/[...path]

Fetch a file from the CDN (public, no auth required).

**Path:** `/api/files/<blob-host>/<object-path>`

**Example:**
```
GET /api/files/abc.public.blob.vercel-storage.com/videos/intro.mp4
```

**Headers supported:**
- `Range` — Byte-range requests
- `If-None-Match` — ETag validation
- `If-Modified-Since` — Conditional requests

**Response:**
- File binary with appropriate `Content-Type`, `Content-Length`, `Cache-Control`, etc.
- Header `x-proxied-by: floverex-blob-proxy` confirms proxy routing

**Note:** Normally accessed via your CDN domain (e.g., `https://cdn.yourdomain.com/videos/intro.mp4`), not the `/api/files` path directly.

## Access your files

After upload, files are immediately available at:

```
https://cdn.yourdomain.com/<path-to-file>
```

Example: if you upload to `videos/intro.mp4`, access it at:

```
https://cdn.yourdomain.com/videos/intro.mp4
```

## Health check

Check system status at `/api/health/cdn` (requires API key if `CDN_API_KEY` is set):

```bash
curl https://cdn.yourdomain.com/api/health/cdn \
  -H "x-cdn-api-key: your_secret_key"
```

Response includes:
- Overall health status
- Blob storage connectivity
- Proxy header verification
- Response times

Browse all uploaded files at `/admin`. Requires API key authentication.

- **Login:** Enter your `CDN_API_KEY`
- **Browse:** Gallery view with images previewed, videos thumbnailed, file sizes and upload dates
- **Direct access:** Click any file to open in new tab

Files are listed most-recent first.
