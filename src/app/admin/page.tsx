"use client";

import { useEffect, useState } from "react";

type FileItem = {
  pathname: string;
  size: number;
  uploadedAt: string;
  url: string;
};

export default function AdminAlbumPage() {
  const [apiKey, setApiKey] = useState("");
  const [isAuthed, setIsAuthed] = useState(false);
  const [files, setFiles] = useState<FileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/admin/files", {
        headers: {
          "x-cdn-api-key": apiKey,
        },
      });

      if (!response.ok) {
        throw new Error("Invalid API key");
      }

      const data = await response.json();
      setFiles(data.files || []);
      setIsAuthed(true);
      localStorage.setItem("cdn_admin_key", apiKey);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem("cdn_admin_key");
    if (saved) {
      setApiKey(saved);
      // Auto-auth with saved key
      fetch("/api/admin/files", {
        headers: {
          "x-cdn-api-key": saved,
        },
      })
        .then((res) => {
          if (res.ok) return res.json();
          throw new Error("Invalid key");
        })
        .then((data) => {
          setFiles(data.files || []);
          setIsAuthed(true);
        })
        .catch(() => {
          localStorage.removeItem("cdn_admin_key");
        });
    }
  }, []);

  if (!isAuthed) {
    return (
      <main style={{ maxWidth: 500, margin: "0 auto", padding: "56px 24px" }}>
        <h1 style={{ fontSize: 32 }}>Admin Album</h1>
        <form onSubmit={handleLogin}>
          <label style={{ display: "block", marginBottom: "12px" }}>
            <div style={{ marginBottom: "4px", fontWeight: "bold" }}>API Key</div>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Enter your CDN_API_KEY"
              disabled={loading}
              required
              style={{
                width: "100%",
                padding: "8px",
                border: "1px solid #ccc",
                borderRadius: "4px",
                boxSizing: "border-box",
              }}
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              padding: "10px",
              backgroundColor: loading ? "#ccc" : "#000",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
              cursor: loading ? "not-allowed" : "pointer",
              fontWeight: "bold",
            }}
          >
            {loading ? "Authenticating..." : "Login"}
          </button>
        </form>
        {error && (
          <div style={{ marginTop: "16px", padding: "12px", backgroundColor: "#fee", borderRadius: "4px", color: "#c00" }}>
            {error}
          </div>
        )}
      </main>
    );
  }

  return (
    <main style={{ maxWidth: 1200, margin: "0 auto", padding: "56px 24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "32px" }}>
        <h1 style={{ fontSize: 32, margin: 0 }}>Admin Album</h1>
        <button
          onClick={() => {
            localStorage.removeItem("cdn_admin_key");
            setIsAuthed(false);
            setApiKey("");
            setFiles([]);
          }}
          style={{
            padding: "8px 16px",
            backgroundColor: "#666",
            color: "#fff",
            border: "none",
            borderRadius: "4px",
            cursor: "pointer",
          }}
        >
          Logout
        </button>
      </div>

      {files.length === 0 ? (
        <p style={{ color: "#666" }}>No files uploaded yet.</p>
      ) : (
        <>
          <p style={{ marginBottom: "24px", color: "#666" }}>
            {files.length} file{files.length !== 1 ? "s" : ""} total
          </p>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
              gap: "16px",
            }}
          >
            {files.map((file) => {
              const isImage = file.pathname.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i);
              const isVideo = file.pathname.match(/\.(mp4|webm|mov|mkv)$/i);

              return (
                <a
                  key={file.pathname}
                  href={file.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <div
                    style={{
                      border: "1px solid #ddd",
                      borderRadius: "8px",
                      overflow: "hidden",
                      backgroundColor: "#f9f9f9",
                      transition: "transform 0.2s, box-shadow 0.2s",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.transform = "translateY(-4px)";
                      e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.1)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.transform = "translateY(0)";
                      e.currentTarget.style.boxShadow = "none";
                    }}
                  >
                    {isImage && (
                      <img
                        src={file.url}
                        alt={file.pathname}
                        style={{
                          width: "100%",
                          height: "160px",
                          objectFit: "cover",
                          backgroundColor: "#e9e9e9",
                        }}
                      />
                    )}
                    {isVideo && (
                      <video
                        style={{
                          width: "100%",
                          height: "160px",
                          backgroundColor: "#000",
                        }}
                      >
                        <source src={file.url} />
                      </video>
                    )}
                    {!isImage && !isVideo && (
                      <div
                        style={{
                          width: "100%",
                          height: "160px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          backgroundColor: "#e9e9e9",
                          fontSize: "14px",
                          fontWeight: "bold",
                          color: "#666",
                        }}
                      >
                        📄
                      </div>
                    )}
                    <div style={{ padding: "12px" }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: "12px",
                          fontWeight: "bold",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {file.pathname.split("/").pop()}
                      </p>
                      <p style={{ margin: "4px 0 0 0", fontSize: "12px", color: "#999" }}>
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <p style={{ margin: "2px 0 0 0", fontSize: "11px", color: "#999" }}>
                        {new Date(file.uploadedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        </>
      )}
    </main>
  );
}
