// Thin wrapper around the FastAPI backend. The web app proxies user requests
// through internal Next.js routes that authenticate the caller, then call into
// FastAPI with the INTERNAL_API_TOKEN header so the queue is never directly
// exposed.

const base = process.env.API_BASE_URL ?? "http://localhost:8000";
const token = process.env.INTERNAL_API_TOKEN ?? "change-me";

export type CreateJobInput = {
  jobId: string;
  pipeline: string;
  scale?: 2 | 4;
  options?: Record<string, unknown>;
  inputKey: string;
};

export async function enqueueJob(input: CreateJobInput) {
  const res = await fetch(`${base}/internal/jobs`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-internal-token": token,
    },
    body: JSON.stringify(input),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`enqueue failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as { ok: true; taskId: string };
}

export async function uploadToApi(file: Blob, filename: string) {
  const fd = new FormData();
  fd.set("file", file, filename);
  const res = await fetch(`${base}/internal/upload`, {
    method: "POST",
    headers: { "x-internal-token": token },
    body: fd,
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`upload failed: ${res.status} ${await res.text()}`);
  }
  return (await res.json()) as {
    key: string;
    hash: string;
    size: number;
    width?: number;
    height?: number;
  };
}

export function publicFileUrl(key: string) {
  // Files are served by FastAPI under /files/{key}; rewrite in next.config.js
  // forwards them through the Next.js origin.
  return `/files/${encodeURIComponent(key)}`;
}
