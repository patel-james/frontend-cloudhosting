import React, { useEffect, useMemo, useState } from "react";
import { useAuth } from "react-oidc-context";
import {
  health,
  listFiles,
  presignUpload,
  uploadToS3,
  deleteFile,
  presignDownload
} from "../api/storageboxApi";


export default function Dashboard() {
  const auth = useAuth();

  const accessToken = auth.user?.access_token || "";
  const idToken = auth.user?.id_token || "";

  const [apiStatus, setApiStatus] = useState("Checking backend...");
  const [files, setFiles] = useState([]);
  const [loadingFiles, setLoadingFiles] = useState(false);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const [error, setError] = useState("");

  const isSignedIn = !!auth.isAuthenticated;

  async function refreshFiles() {
    if (!accessToken) return;

    setLoadingFiles(true);
    setError("");
    try {
      const data = await listFiles(accessToken);
      setFiles(data.files || []);
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setLoadingFiles(false);
    }
  }

  useEffect(() => {
    let mounted = true;

    async function run() {
      setError("");

      // 1) health check (no token needed)
      try {
        await health();
        if (mounted) setApiStatus("API reachable");
      } catch (e) {
        if (mounted) setApiStatus("API not reachable");
        if (mounted) setError(String(e?.message || e));
        return;
      }

      // 2) list files (token needed)
      if (accessToken) {
        await refreshFiles();
      }
    }

    run();
    return () => {
      mounted = false;
    };
  }, [accessToken]);

  async function handleUpload() {
    if (!selectedFile) return;
    if (!accessToken) {
      setError("No access token found. Are you signed in?");
      return;
    }

    setUploading(true);
    setError("");
    try {
      // Ask backend for presigned PUT URL
      const presign = await presignUpload(accessToken, {
        filename: selectedFile.name,
        content_type: selectedFile.type || "application/octet-stream",
      });

      // Upload the actual bytes directly to S3
      await uploadToS3(presign.upload_url, selectedFile, selectedFile.type);

      // Refresh list
      setSelectedFile(null);
      await refreshFiles();
    } catch (e) {
      setError(String(e?.message || e));
    } finally {
      setUploading(false);
    }
  }

  async function handleDelete(objectKey) {
    if (!accessToken) return;

    const ok = window.confirm("Delete this file?");
    if (!ok) return;

    setError("");
    try {
      await deleteFile(accessToken, objectKey);
      await refreshFiles();
    } catch (e) {
      setError(String(e?.message || e));
    }
  }
  // jp
  async function handleDownload(objectKey) {
    const accessToken = auth.user?.access_token;
    const { download_url } = await presignDownload(accessToken, objectKey);

  // This opens the file in a new tab (or downloads depending on file type/browser).
    window.open(download_url, "_blank", "noopener,noreferrer");
  }
  // jp
  if (!isSignedIn) {
    return (
      <div style={{ padding: 24, fontFamily: "system-ui" }}>
        <h1>Dashboard</h1>
        <p>You're not signed in.</p>
        <button onClick={() => auth.signinRedirect()}>Sign in</button>
      </div>
    );
  }

  return (
    <div style={{ padding: 24, fontFamily: "system-ui", maxWidth: 900 }}>
      <h1 style={{ marginBottom: 8 }}>Dashboard</h1>
      <div style={{ marginBottom: 16 }}>
        <div>Email: {auth.user?.profile?.email || "(no email scope)"}</div>
        <button style={{ marginTop: 8 }} onClick={() => auth.signoutRedirect()}>
          Sign out
        </button>
      </div>

      <hr style={{ margin: "16px 0" }} />

      <div style={{ marginBottom: 12 }}>
        <strong>Backend:</strong> {apiStatus}
        <button
          style={{ marginLeft: 12 }}
          onClick={refreshFiles}
          disabled={!accessToken || loadingFiles}
        >
          {loadingFiles ? "Refreshing..." : "Refresh files"}
        </button>
      </div>

      {error ? (
        <div style={{ padding: 12, border: "1px solid #ccc", marginBottom: 16 }}>
          <strong>Error:</strong> {error}
        </div>
      ) : null}

      <div style={{ padding: 12, border: "1px solid #ccc", marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>Upload</h2>
        <input
          type="file"
          onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
        />
        <div style={{ marginTop: 8 }}>
          <button onClick={handleUpload} disabled={!selectedFile || uploading}>
            {uploading ? "Uploading..." : "Upload to S3"}
          </button>
          {selectedFile ? (
            <span style={{ marginLeft: 12 }}>
              Selected: <strong>{selectedFile.name}</strong>
            </span>
          ) : null}
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <h2>Your files</h2>
        {loadingFiles ? (
          <div>Loading...</div>
        ) : files.length === 0 ? (
          <div>No files yet.</div>
        ) : (
          <div style={{ border: "1px solid #ccc" }}>
            {files.map((f) => (
              <div
                key={f.object_key}
                style={{
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: 10,
                  borderBottom: "1px solid #eee",
                }}
              >
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                      fontSize: 12,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={f.object_key}
                  >
                    {f.object_key}
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>
                    {f.size_bytes} bytes • {f.last_modified}
                  </div>
                </div>

                <button onClick={() => handleDownload(f.object_key)}>
                Download
                </button>
                
                <button onClick={() => handleDelete(f.object_key)}>
                  Delete
                </button>

              </div>
            ))}
          </div>
        )}
      </div>

      <hr style={{ margin: "16px 0" }} />

      <details>
        <summary style={{ cursor: "pointer", fontWeight: 600 }}>
          Tokens (debug)
        </summary>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 600 }}>ID Token</div>
          <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {idToken}
          </pre>
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 600 }}>Access Token</div>
          <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
            {accessToken}
          </pre>
        </div>
      </details>
    </div>
  );
}
