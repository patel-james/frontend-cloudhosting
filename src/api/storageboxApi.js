const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000";
console.log("VITE_API_BASE_URL =", import.meta.env.VITE_API_BASE_URL);
console.log("API_BASE =", API_BASE);

export async function health() {
  const r = await fetch(`${API_BASE}/health`);
  if (!r.ok) throw new Error(`Health failed: ${r.status}`);
  return r.json();
}

export async function listFiles(accessToken) {
  const r = await fetch(`${API_BASE}/files`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

// body = { filename: "...", content_type: "..." }
export async function presignUpload(accessToken, body) {
  const r = await fetch(`${API_BASE}/presign/upload`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json(); // { object_key, upload_url, expires_in_seconds }
}

export async function uploadToS3(uploadUrl, file, contentTypeOverride) {
  const r = await fetch(uploadUrl, {
    method: "PUT",
    headers: {
      "Content-Type":
        contentTypeOverride || file.type || "application/octet-stream",
    },
    body: file,
  });
  if (!r.ok) throw new Error(`S3 upload failed: ${r.status}`);
  return true;
}

export async function deleteFile(accessToken, objectKey) {
  const url = new URL(`${API_BASE}/files`);
  url.searchParams.set("object_key", objectKey);

  const r = await fetch(url.toString(), {
    method: "DELETE",
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function presignDownload(accessToken, objectKey) {
  const r = await fetch(`${API_BASE}/presign/download`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ object_key: objectKey }),
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json(); // { download_url, expires_in_seconds }
}
