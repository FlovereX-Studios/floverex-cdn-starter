export default function HomePage() {
  return (
    <main style={{ maxWidth: 760, margin: "0 auto", padding: "56px 24px", lineHeight: 1.6 }}>
      <h1 style={{ fontSize: 36, margin: 0 }}>CDN Starter</h1>
      <p>This project powers a simple CDN proxy on top of Vercel Blob.</p>
      <ul>
        <li>Health check: /api/health/cdn</li>
        <li>Upload endpoint: /api/upload (POST multipart form with file + optional filename)</li>
        <li>CDN endpoint: your CDN host + /object/path</li>
      </ul>
      <p>Bind your custom domain (like cdn.yourdomain.com) to this Vercel project and set env vars.</p>
    </main>
  );
}
