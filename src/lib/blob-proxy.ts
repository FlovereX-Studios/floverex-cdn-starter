const VERCEL_BLOB_HOST_SUFFIX = ".public.blob.vercel-storage.com";

const configuredHosts = (process.env.VERCEL_BLOB_PUBLIC_HOSTS ?? "")
  .split(",")
  .map((value) => value.trim().toLowerCase())
  .filter(Boolean);

const configuredPrimaryHost =
  process.env.VERCEL_BLOB_PUBLIC_HOST?.trim().toLowerCase() ?? "";

const configuredCdnPublicOrigin = process.env.CDN_PUBLIC_ORIGIN?.trim() ?? "";

function normalizePath(pathname: string) {
  return pathname.replace(/^\/+/, "");
}

export function isAllowedBlobHost(hostname: string) {
  const normalized = hostname.trim().toLowerCase();

  if (configuredHosts.length > 0) {
    return configuredHosts.includes(normalized);
  }

  if (configuredPrimaryHost) {
    return normalized === configuredPrimaryHost;
  }

  return normalized.endsWith(VERCEL_BLOB_HOST_SUFFIX);
}

export function blobUrlToProxyPath(blobUrl: string) {
  const parsed = new URL(blobUrl);

  if (!isAllowedBlobHost(parsed.hostname)) {
    throw new Error("Blob host is not allowlisted");
  }

  const objectPath = normalizePath(parsed.pathname);
  if (!objectPath) {
    throw new Error("Blob URL is missing an object path");
  }

  return `/api/files/${parsed.hostname}/${objectPath}${parsed.search}`;
}

export function blobUrlToCdnUrl(blobUrl: string) {
  const parsed = new URL(blobUrl);

  if (!isAllowedBlobHost(parsed.hostname)) {
    throw new Error("Blob host is not allowlisted");
  }

  if (!configuredCdnPublicOrigin) {
    throw new Error("CDN_PUBLIC_ORIGIN is not set");
  }

  const cdnOrigin = configuredCdnPublicOrigin.replace(/\/$/, "");
  return `${cdnOrigin}${parsed.pathname}${parsed.search}`;
}

export function resolveBlobHostFromSegments(segments: string[]) {
  if (segments.length === 0) {
    throw new Error("Missing blob path");
  }

  const firstSegment = segments[0].toLowerCase();
  if (isAllowedBlobHost(firstSegment)) {
    return {
      host: firstSegment,
      objectPathSegments: segments.slice(1),
    };
  }

  if (!configuredPrimaryHost) {
    throw new Error(
      "Missing blob host. Include hostname in /api/files/<blob-host>/... or set VERCEL_BLOB_PUBLIC_HOST"
    );
  }

  return {
    host: configuredPrimaryHost,
    objectPathSegments: segments,
  };
}
