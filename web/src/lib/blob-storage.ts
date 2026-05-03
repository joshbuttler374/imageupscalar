// Storage abstraction for processed images.
//
// Three modes, picked automatically by env:
//
// 1. Supabase Storage (`SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`) — free
//    1GB, recommended for production-ish free deployments.
// 2. Cloudflare R2 (`R2_*`) — existing path, kept for self-hosters who want
//    higher quotas.
// 3. None — caller falls back to returning images inline as data URLs.
//
// The `store()` helper picks the first mode whose env vars are configured;
// `publicUrl()` returns the resulting CDN-fronted URL.

import crypto from "node:crypto";

export type StoreInput = {
  buffer: Buffer;
  contentType: string;
  prefix: "inputs" | "outputs";
};

export type StoreResult = {
  key: string;
  url: string;
  size: number;
  hash: string;
};

export function hashBuffer(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

export function makeKey(prefix: "inputs" | "outputs", hash: string, ext: string) {
  const a = hash.slice(0, 2);
  const b = hash.slice(2, 4);
  const cleanExt = ext.startsWith(".") ? ext : `.${ext}`;
  return `${prefix}/${a}/${b}/${hash}${cleanExt}`;
}

export function isStorageConfigured(): "supabase" | "r2" | null {
  if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
    return "supabase";
  if (process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID) return "r2";
  return null;
}

export async function store(input: StoreInput): Promise<StoreResult | null> {
  const mode = isStorageConfigured();
  if (!mode) return null;
  const hash = hashBuffer(input.buffer);
  const ext = input.contentType.split("/")[1]?.replace("jpeg", "jpg") ?? "bin";
  const key = makeKey(input.prefix, hash, ext);

  if (mode === "supabase") {
    const supabaseUrl = process.env.SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const bucket = process.env.SUPABASE_BUCKET ?? "imageupscalar";
    const uploadUrl = `${supabaseUrl}/storage/v1/object/${bucket}/${key}`;
    const res = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": input.contentType,
        "x-upsert": "true",
      },
      body: new Uint8Array(input.buffer),
    });
    if (!res.ok && res.status !== 409) {
      // 409 = already exists, which is fine since the key is content-addressed.
      throw new Error(
        `supabase upload failed: ${res.status} ${await res.text()}`,
      );
    }
    return {
      key,
      url: `${supabaseUrl}/storage/v1/object/public/${bucket}/${key}`,
      size: input.buffer.byteLength,
      hash,
    };
  }

  // R2 mode requires aws-sdk; left to the FastAPI backend for self-hosters.
  // For Vercel-only deploys, prefer SUPABASE_URL.
  throw new Error(
    "R2 storage is not supported from the Vercel runtime. Set SUPABASE_URL+SUPABASE_SERVICE_ROLE_KEY, or self-host the api/ backend.",
  );
}

export function publicUrlForKey(key: string | null | undefined): string | null {
  if (!key) return null;
  if (key.startsWith("inline:")) return null;
  if (process.env.SUPABASE_URL) {
    const bucket = process.env.SUPABASE_BUCKET ?? "imageupscalar";
    return `${process.env.SUPABASE_URL}/storage/v1/object/public/${bucket}/${key}`;
  }
  return null;
}

export async function deleteKeys(keys: (string | null | undefined)[]): Promise<void> {
  const live = keys.filter(
    (k): k is string => typeof k === "string" && k.length > 0 && !k.startsWith("inline:"),
  );
  if (live.length === 0) return;
  const mode = isStorageConfigured();
  if (mode === "supabase") {
    const supabaseUrl = process.env.SUPABASE_URL!;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    const bucket = process.env.SUPABASE_BUCKET ?? "imageupscalar";
    await fetch(`${supabaseUrl}/storage/v1/object/${bucket}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: live }),
    }).catch(() => {});
  }
}
