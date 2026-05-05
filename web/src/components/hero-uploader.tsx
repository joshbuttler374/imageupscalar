"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
} from "react-compare-slider";
import {
  CloudUpload,
  Loader2,
  Download,
  Trash2,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Pipeline =
  | "UPSCALE_2X"
  | "UPSCALE_4X"
  | "FACE_ENHANCE"
  | "BG_REMOVE"
  | "RESTORE"
  | "SHARPEN";

type ProcessResponse = {
  id: string | null;
  status: "COMPLETED";
  pipeline: Pipeline;
  fileName: string;
  fileSize: number;
  inputWidth: number;
  inputHeight: number;
  outputWidth: number;
  outputHeight: number;
  durationMs: number;
  provider: "replicate" | "hf-space" | "sharp";
  outputUrl: string | null;
  outputDataUrl: string;
  storageMode: "supabase" | "r2" | null;
  createdAt: string;
};

type Sample = { src: string; alt: string };

const SAMPLES: Sample[] = [
  { src: "/samples/pet.jpg", alt: "pet sample" },
  { src: "/samples/landscape.jpg", alt: "landscape sample" },
  { src: "/samples/portrait.jpg", alt: "portrait sample" },
  { src: "/samples/art.jpg", alt: "art sample" },
];

function pipelineLabel(p: Pipeline) {
  return (
    {
      UPSCALE_2X: "2× upscale",
      UPSCALE_4X: "4× upscale",
      FACE_ENHANCE: "Face enhance",
      BG_REMOVE: "Background remove",
      RESTORE: "Old photo restore",
      SHARPEN: "Sharpen",
    } as const
  )[p];
}

export function HeroUploader() {
  const [pipeline, setPipeline] = useState<Pipeline>("UPSCALE_4X");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    inputUrl: string;
    outputUrl: string;
    fileName: string;
    inputW: number;
    inputH: number;
    outputW: number;
    outputH: number;
    durationMs: number;
    provider: "replicate" | "hf-space" | "sharp";
  } | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const upload = useCallback(
    async (file: File) => {
      setError(null);
      setBusy(true);
      const fileReader = new FileReader();
      const inputUrl: string = await new Promise((resolve, reject) => {
        fileReader.onload = () => resolve(fileReader.result as string);
        fileReader.onerror = reject;
        fileReader.readAsDataURL(file);
      });
      try {
        const fd = new FormData();
        fd.set("file", file);
        fd.set("pipeline", pipeline);
        const res = await fetch("/api/jobs", { method: "POST", body: fd });
        if (!res.ok) {
          const msg = await res.text();
          setError(msg || `HTTP ${res.status}`);
          return;
        }
        const data = (await res.json()) as ProcessResponse;
        setResult({
          inputUrl,
          outputUrl: data.outputUrl ?? data.outputDataUrl,
          fileName: data.fileName,
          inputW: data.inputWidth,
          inputH: data.inputHeight,
          outputW: data.outputWidth,
          outputH: data.outputHeight,
          durationMs: data.durationMs,
          provider: data.provider,
        });
        // Scroll into the slider after a brief delay
        setTimeout(() => {
          cardRef.current?.scrollIntoView({
            behavior: "smooth",
            block: "center",
          });
        }, 80);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [pipeline],
  );

  const onDrop = useCallback(
    (files: File[]) => {
      if (files[0]) void upload(files[0]);
    },
    [upload],
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp"] },
    multiple: false,
    maxSize: 12 * 1024 * 1024,
    noClick: true,
    noKeyboard: true,
  });

  // Ctrl+V paste support
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (busy) return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            void upload(f);
            return;
          }
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [busy, upload]);

  async function trySample(src: string) {
    if (busy) return;
    try {
      const blob = await (await fetch(src)).blob();
      const fname = src.split("/").pop() ?? "sample.jpg";
      const file = new File([blob], fname, {
        type: blob.type || "image/jpeg",
      });
      void upload(file);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div ref={cardRef} className="grid lg:grid-cols-2 gap-6">
      {/* Left — preview / sample slider */}
      <Card className="overflow-hidden">
        <div className="aspect-square w-full bg-bg-subtle">
          <ReactCompareSlider
            itemOne={
              <ReactCompareSliderImage
                src={result?.inputUrl ?? "/samples/hero-before.jpg"}
                alt="before"
                style={{ objectFit: "cover" }}
              />
            }
            itemTwo={
              <ReactCompareSliderImage
                src={result?.outputUrl ?? "/samples/hero-after.jpg"}
                alt="after"
                style={{ objectFit: "cover" }}
              />
            }
            style={{ height: "100%", width: "100%" }}
          />
        </div>
        {result ? (
          <div className="flex items-center justify-between gap-3 p-4 border-t border-border bg-bg-elevated">
            <div className="text-xs text-muted-fg min-w-0">
              <div className="truncate text-fg font-medium">
                {result.fileName}
              </div>
              <div className="truncate">
                {pipelineLabel(pipeline)} · {result.inputW}×{result.inputH} →{" "}
                {result.outputW}×{result.outputH} ·{" "}
                <span
                  className={
                    result.provider === "sharp"
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-emerald-600 dark:text-emerald-400"
                  }
                >
                  {result.provider === "replicate"
                    ? "Real-ESRGAN"
                    : result.provider === "hf-space"
                      ? "Real-ESRGAN (HF)"
                      : "algorithmic"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button asChild size="sm" variant="default">
                <a
                  href={result.outputUrl}
                  download={`upscaled-${result.fileName}.png`}
                >
                  <Download className="h-4 w-4" />
                  Download
                </a>
              </Button>
              <Button
                size="icon"
                variant="ghost"
                onClick={() => setResult(null)}
                aria-label="Reset"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="px-4 py-3 border-t border-border text-center text-xs text-muted-fg">
            Drag the divider to compare before / after
          </div>
        )}
      </Card>

      {/* Right — upload card */}
      <Card>
        <CardContent className="p-0">
          <div
            {...getRootProps()}
            className={cn(
              "relative rounded-2xl border-2 border-dashed transition-colors p-8 lg:p-12 text-center",
              isDragActive
                ? "border-accent bg-accent/10"
                : "border-border-strong bg-transparent",
            )}
            aria-busy={busy}
          >
            <input {...getInputProps()} />
            <div className="grid h-16 w-16 place-items-center mx-auto rounded-2xl bg-accent/10 text-accent">
              {busy ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : (
                <CloudUpload className="h-7 w-7" />
              )}
            </div>
            <h3 className="mt-5 text-lg font-semibold text-fg">
              {busy
                ? "Upscaling — usually 2-5 seconds"
                : "Upload to get high-resolution images"}
            </h3>
            <p className="mt-1 text-sm text-muted-fg">
              {isDragActive
                ? "Drop your image here…"
                : "Drag & drop, click to browse, or paste with Ctrl+V"}
            </p>

            <div className="mt-6 flex items-center justify-center gap-2">
              <select
                value={pipeline}
                onChange={(e) => setPipeline(e.target.value as Pipeline)}
                className="h-10 rounded-lg border border-border bg-bg-elevated px-3 text-sm text-fg focus:outline-none focus:ring-2 focus:ring-accent/60"
              >
                <option value="UPSCALE_4X">4× upscale</option>
                <option value="UPSCALE_2X">2× upscale</option>
                <option value="FACE_ENHANCE">Face enhance</option>
                <option value="RESTORE">Old photo restore</option>
                <option value="SHARPEN">Sharpen</option>
                <option value="BG_REMOVE">Background remove</option>
              </select>
              <Button
                type="button"
                size="lg"
                variant="default"
                disabled={busy}
                className="rounded-full"
                onClick={() => open()}
              >
                <CloudUpload className="h-5 w-5" />
                Upload Image
              </Button>
            </div>

            <p className="mt-5 text-xs text-muted-fg max-w-sm mx-auto">
              JPG, PNG, WebP up to 12 MB. By uploading, you agree to our terms.
              Files aren&apos;t stored unless you sign in.
            </p>

            {error ? (
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-300">
                <AlertCircle className="h-4 w-4" />
                {error}
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <div className="lg:col-span-2 -mt-2">
        <p className="text-center text-sm text-muted-fg">
          No image? Try one of these:
        </p>
        <div className="mt-3 flex items-center justify-center gap-3 flex-wrap">
          {SAMPLES.map((s) => (
            <button
              key={s.src}
              type="button"
              onClick={() => trySample(s.src)}
              disabled={busy}
              className="overflow-hidden rounded-xl border border-border ring-offset-bg-elevated transition-all hover:scale-[1.04] hover:ring-2 hover:ring-accent/60 disabled:opacity-50"
              aria-label={`Try ${s.alt}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.src}
                alt={s.alt}
                width={64}
                height={64}
                className="h-16 w-16 object-cover"
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
