import { put } from "@vercel/blob";
import { NextRequest, NextResponse } from "next/server";

import { blobUrlToCdnUrl, blobUrlToProxyPath } from "@/lib/blob-proxy";

function isAuthorized(request: NextRequest) {
  const configuredApiKey = process.env.CDN_API_KEY?.trim();

  if (!configuredApiKey) {
    return false;
  }

  const headerApiKey = request.headers.get("x-cdn-api-key")?.trim();
  const authHeader = request.headers.get("authorization")?.trim();
  const bearerToken = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  return headerApiKey === configuredApiKey || bearerToken === configuredApiKey;
}

function sanitizeFilename(filename: string) {
  return filename.replace(/[^a-zA-Z0-9._/-]/g, "_").replace(/^\/+/, "");
}

export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const requestedFilename = (formData.get("filename") as string | null) ?? "";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const maxSize = 500 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "File too large. Maximum size is 500MB." },
        { status: 400 }
      );
    }

    const baseName = requestedFilename || file.name || `upload-${Date.now()}`;
    const filename = sanitizeFilename(baseName);

    if (!filename) {
      return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const blob = await put(filename, bytes, {
      access: "public",
      contentType: file.type || undefined,
      addRandomSuffix: true,
    });

    let proxyUrl: string;
    let cdnUrl: string;
    try {
      proxyUrl = blobUrlToProxyPath(blob.url);
      cdnUrl = blobUrlToCdnUrl(blob.url);
    } catch (urlError) {
      return NextResponse.json(
        {
          error: "Upload succeeded but URL conversion failed",
          details:
            urlError instanceof Error ? urlError.message : "Unknown error",
          blobUrl: blob.url,
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      url: cdnUrl,
      proxyUrl,
      blobUrl: blob.url,
      pathname: blob.pathname,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Upload failed",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
