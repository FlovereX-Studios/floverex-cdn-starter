import { NextRequest, NextResponse } from "next/server";
import { list } from "@vercel/blob";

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

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { blobs } = await list({ limit: 1000 });

    const files = blobs
      .map((blob) => {
        const cdnOrigin = process.env.CDN_PUBLIC_ORIGIN?.replace(/\/$/, "") || "";
        const url = cdnOrigin ? `${cdnOrigin}/${blob.pathname}` : blob.url;

        return {
          pathname: blob.pathname,
          size: blob.size,
          uploadedAt: blob.uploadedAt?.toISOString() || new Date().toISOString(),
          url,
        };
      })
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime());

    return NextResponse.json({
      files,
      total: files.length,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Failed to list files",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
