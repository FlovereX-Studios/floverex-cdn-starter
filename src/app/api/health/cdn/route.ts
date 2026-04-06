import { NextRequest, NextResponse } from "next/server";

const DEFAULT_OBJECT_PATH = "health/ping.txt";

export const dynamic = "force-dynamic";

function normalizeObjectPath(pathname: string) {
  return pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

function isAuthorized(request: NextRequest) {
  const configuredApiKey = process.env.CDN_API_KEY?.trim();

  if (!configuredApiKey) {
    return true;
  }

  const headerApiKey = request.headers.get("x-cdn-api-key")?.trim();
  const authHeader = request.headers.get("authorization")?.trim();
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  return headerApiKey === configuredApiKey || bearerToken === configuredApiKey;
}

async function headCheck(url: string) {
  const startedAt = Date.now();

  try {
    const response = await fetch(url, {
      method: "HEAD",
      cache: "no-store",
      redirect: "follow",
    });

    const elapsedMs = Date.now() - startedAt;

    return {
      ok: response.ok || response.status === 304,
      status: response.status,
      elapsedMs,
      contentType: response.headers.get("content-type"),
      contentLength: response.headers.get("content-length"),
      etag: response.headers.get("etag"),
      proxiedBy: response.headers.get("x-proxied-by"),
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      elapsedMs: Date.now() - startedAt,
      error: error instanceof Error ? error.message : "Unknown error",
      contentType: null,
      contentLength: null,
      etag: null,
      proxiedBy: null,
    };
  }
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const blobHost = process.env.VERCEL_BLOB_PUBLIC_HOST;
  const cdnOrigin = process.env.CDN_PUBLIC_ORIGIN?.replace(/\/$/, "");

  if (!blobHost || !cdnOrigin) {
    return NextResponse.json(
      {
        healthy: false,
        error: "Missing required env vars",
        required: ["VERCEL_BLOB_PUBLIC_HOST", "CDN_PUBLIC_ORIGIN"],
      },
      { status: 500 }
    );
  }

  const objectPath = normalizeObjectPath(
    process.env.CDN_HEALTHCHECK_OBJECT_PATH ?? DEFAULT_OBJECT_PATH
  );

  const blobUrl = `https://${blobHost}/${objectPath}`;
  const cdnUrl = `${cdnOrigin}/${objectPath}`;

  const [blobDirect, cdnViaProxy] = await Promise.all([
    headCheck(blobUrl),
    headCheck(cdnUrl),
  ]);

  const healthy = blobDirect.ok && cdnViaProxy.ok;

  return NextResponse.json(
    {
      healthy,
      timestamp: new Date().toISOString(),
      target: {
        blobHost,
        cdnOrigin,
        objectPath,
      },
      checks: {
        blobDirect,
        cdnViaProxy,
      },
      notes: {
        expectedProxyHeader: "x-proxied-by: floverex-blob-proxy",
        proxyHeaderSeen: cdnViaProxy.proxiedBy === "floverex-blob-proxy",
      },
    },
    {
      status: healthy ? 200 : 503,
      headers: {
        "cache-control": "no-store",
      },
    }
  );
}
