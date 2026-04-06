import type { NextRequest } from "next/server";

import { resolveBlobHostFromSegments } from "@/lib/blob-proxy";

type RouteContext = {
  params: Promise<{
    path: string[];
  }>;
};

const REQUEST_HEADERS_TO_FORWARD = [
  "range",
  "if-none-match",
  "if-modified-since",
  "accept",
  "accept-encoding",
] as const;

const RESPONSE_HEADERS_TO_FORWARD = [
  "content-type",
  "content-length",
  "content-range",
  "accept-ranges",
  "cache-control",
  "etag",
  "last-modified",
  "content-disposition",
] as const;

function buildEncodedObjectPath(segments: string[]) {
  return segments
    .map((segment) => encodeURIComponent(segment))
    .join("/")
    .replace(/^\/+/, "");
}

async function proxyBlobFile(
  request: NextRequest,
  context: RouteContext,
  method: "GET" | "HEAD"
) {
  try {
    const { path } = await context.params;
    const { host, objectPathSegments } = resolveBlobHostFromSegments(path);

    if (objectPathSegments.length === 0) {
      return Response.json({ error: "Missing blob object path" }, { status: 400 });
    }

    const objectPath = buildEncodedObjectPath(objectPathSegments);
    if (!objectPath) {
      return Response.json({ error: "Missing blob object path" }, { status: 400 });
    }

    const upstreamUrl = new URL(`https://${host}/${objectPath}`);
    upstreamUrl.search = request.nextUrl.search;

    const outboundHeaders = new Headers();
    for (const headerName of REQUEST_HEADERS_TO_FORWARD) {
      const value = request.headers.get(headerName);
      if (value) {
        outboundHeaders.set(headerName, value);
      }
    }

    const upstreamResponse = await fetch(upstreamUrl, {
      method,
      headers: outboundHeaders,
      redirect: "follow",
    });

    const headers = new Headers();
    for (const headerName of RESPONSE_HEADERS_TO_FORWARD) {
      const value = upstreamResponse.headers.get(headerName);
      if (value) {
        headers.set(headerName, value);
      }
    }

    headers.set("x-proxied-by", "floverex-blob-proxy");

    return new Response(method === "HEAD" ? null : upstreamResponse.body, {
      status: upstreamResponse.status,
      headers,
    });
  } catch (error) {
    return Response.json(
      {
        error: "Blob proxy failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 }
    );
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyBlobFile(request, context, "GET");
}

export async function HEAD(request: NextRequest, context: RouteContext) {
  return proxyBlobFile(request, context, "HEAD");
}
