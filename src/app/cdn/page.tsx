export default function CDNLandingPage() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "56px 24px", lineHeight: 1.6 }}>
      <h1 style={{ fontSize: 36, margin: 0 }}>Your CDN is online</h1>
      <p>
        This host is configured as a CDN origin backed by Vercel Blob.
      </p>
      <p>
        Requesting any file path on this host automatically rewrites to the
        proxy route.
      </p>
      <p>
        Example: <code>/assets/image.png</code>
      </p>
      <p>
        Health check endpoint: <code>/api/health/cdn</code>
      </p>
    </main>
  );
}
