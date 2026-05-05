"use client";

import { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import {
  ImageUp,
  Loader2,
  Trash2,
  Download,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  ReactCompareSlider,
  ReactCompareSliderImage,
} from "react-compare-slider";
import { formatBytes, cn } from "@/lib/utils";

type Pipeline =
  | "UPSCALE_2X"
  | "UPSCALE_4X"
  | "FACE_ENHANCE"
  | "BG_REMOVE"
  | "RESTORE"
  | "SHARPEN";

type JobStatus = "PROCESSING" | "COMPLETED" | "FAILED" | "DELETED";

type Job = {
  id: string;
  status: JobStatus;
  pipeline: Pipeline;
  inputUrl: string;
  outputUrl?: string;
  errorMessage?: string;
  createdAt: string;
  fileName: string;
  fileSize: number;
  inputWidth?: number;
  inputHeight?: number;
  outputWidth?: number;
  outputHeight?: number;
  durationMs?: number;
  provider?: "replicate" | "hf-space" | "sharp";
};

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

const PIPELINE_LABELS: Record<Pipeline, string> = {
  UPSCALE_2X: "2× Upscale",
  UPSCALE_4X: "4× Upscale",
  FACE_ENHANCE: "Face Enhancement",
  BG_REMOVE: "Background Remover",
  RESTORE: "Old Photo Restoration",
  SHARPEN: "Sharpen",
};

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export function UploadStudio({
  enabled,
  limits,
}: {
  enabled: Record<string, boolean>;
  limits: {
    guestPerHour: number;
    userPerHour: number;
    maxBatchGuest: number;
    maxBatchUser: number;
    maxFileSizeMb: number;
  };
}) {
  const [pipeline, setPipeline] = useState<Pipeline>("UPSCALE_2X");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availablePipelines = useMemo(
    () =>
      (Object.keys(PIPELINE_LABELS) as Pipeline[]).filter(
        (p) => enabled[p] !== false,
      ),
    [enabled],
  );

  const onDrop = useCallback(
    async (files: File[]) => {
      setError(null);
      if (files.length === 0) return;
      const max = limits.maxBatchUser;
      const accepted = files.slice(0, max);
      if (files.length > max) {
        setError(`Batch limited to ${max} images per submission.`);
      }

      setSubmitting(true);
      try {
        for (const file of accepted) {
          const inputUrl = await readAsDataUrl(file);
          const tempId = `tmp-${Date.now()}-${file.name}`;
          const placeholder: Job = {
            id: tempId,
            status: "PROCESSING",
            pipeline,
            inputUrl,
            createdAt: new Date().toISOString(),
            fileName: file.name,
            fileSize: file.size,
          };
          setJobs((prev) => [placeholder, ...prev]);

          try {
            const fd = new FormData();
            fd.set("file", file);
            fd.set("pipeline", pipeline);
            const res = await fetch("/api/jobs", {
              method: "POST",
              body: fd,
            });
            if (!res.ok) {
              const msg = await res.text();
              setJobs((prev) =>
                prev.map((j) =>
                  j.id === tempId
                    ? { ...j, status: "FAILED", errorMessage: msg || `HTTP ${res.status}` }
                    : j,
                ),
              );
              setError(`Upload failed: ${msg}`);
              continue;
            }
            const result = (await res.json()) as ProcessResponse;
            setJobs((prev) =>
              prev.map((j) =>
                j.id === tempId
                  ? {
                      ...j,
                      id: result.id ?? tempId,
                      status: "COMPLETED",
                      outputUrl: result.outputUrl ?? result.outputDataUrl,
                      inputWidth: result.inputWidth,
                      inputHeight: result.inputHeight,
                      outputWidth: result.outputWidth,
                      outputHeight: result.outputHeight,
                      durationMs: result.durationMs,
                      provider: result.provider,
                    }
                  : j,
              ),
            );
          } catch (e) {
            setJobs((prev) =>
              prev.map((j) =>
                j.id === tempId
                  ? { ...j, status: "FAILED", errorMessage: (e as Error).message }
                  : j,
              ),
            );
          }
        }
      } finally {
        setSubmitting(false);
      }
    },
    [pipeline, limits.maxBatchUser],
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { "image/*": [".png", ".jpg", ".jpeg", ".webp"] },
    maxSize: limits.maxFileSizeMb * 1024 * 1024,
    multiple: true,
  });

  async function deleteJob(id: string) {
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: "DELETED" } : j)),
    );
    if (!id.startsWith("tmp-")) {
      await fetch(`/api/jobs/${id}`, { method: "DELETE" }).catch(() => {});
    }
    setJobs((prev) => prev.filter((j) => j.id !== id));
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[320px,1fr]">
      <Card>
        <CardContent className="space-y-4">
          <div>
            <label className="text-xs uppercase tracking-wide text-muted-fg">
              Pipeline
            </label>
            <Select
              className="mt-1"
              value={pipeline}
              onChange={(e) => setPipeline(e.target.value as Pipeline)}
            >
              {availablePipelines.map((p) => (
                <option key={p} value={p}>
                  {PIPELINE_LABELS[p]}
                </option>
              ))}
            </Select>
          </div>

          <div className="text-xs text-muted-fg space-y-1">
            <div>
              <Badge variant="outline">Batch</Badge> up to{" "}
              <span className="text-fg">{limits.maxBatchUser}</span> images
              per submit.
            </div>
            <div>
              <Badge variant="outline">Max size</Badge>{" "}
              <span className="text-fg">{limits.maxFileSizeMb} MB</span> per
              file.
            </div>
            <div>
              <Badge variant="outline">Rate</Badge>{" "}
              <span className="text-fg">{limits.userPerHour}</span>/hr signed
              in,{" "}
              <span className="text-fg">{limits.guestPerHour}</span>/hr guest.
            </div>
          </div>

          {error ? (
            <div className="flex gap-2 items-start text-xs text-amber-600 dark:text-amber-300">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="space-y-6">
        <div
          {...getRootProps()}
          className={cn(
            "rounded-2xl border-2 border-dashed transition-colors p-10 text-center cursor-pointer",
            isDragActive
              ? "border-accent bg-accent/10"
              : "border-border-strong bg-bg-elevated hover:bg-bg-subtle",
          )}
        >
          <input {...getInputProps()} />
          <div className="grid h-14 w-14 place-items-center mx-auto rounded-xl bg-accent-gradient shadow-soft">
            {submitting ? (
              <Loader2 className="h-6 w-6 text-white animate-spin" />
            ) : (
              <ImageUp className="h-6 w-6 text-white" />
            )}
          </div>
          <h3 className="mt-4 text-lg font-medium">
            {isDragActive
              ? "Drop them here"
              : "Drag & drop images, or click to browse"}
          </h3>
          <p className="text-muted-fg text-sm mt-1">
            JPG, PNG, WebP — up to {limits.maxBatchUser} files per submit.
          </p>
        </div>

        {jobs.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {jobs.map((j) => (
              <JobCard key={j.id} job={j} onDelete={deleteJob} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function JobCard({
  job,
  onDelete,
}: {
  job: Job;
  onDelete: (id: string) => void;
}) {
  const isDone = job.status === "COMPLETED" && job.outputUrl;
  return (
    <Card>
      <div className="aspect-video w-full overflow-hidden rounded-t-2xl bg-bg-subtle">
        {isDone ? (
          <ReactCompareSlider
            itemOne={
              <ReactCompareSliderImage
                src={job.inputUrl}
                alt={`${job.fileName} before`}
              />
            }
            itemTwo={
              <ReactCompareSliderImage
                src={job.outputUrl!}
                alt={`${job.fileName} after`}
              />
            }
            style={{ height: "100%", width: "100%" }}
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={job.inputUrl}
            alt={job.fileName}
            className="h-full w-full object-cover opacity-70"
          />
        )}
      </div>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-fg">
              {job.fileName}
            </div>
            <div className="text-xs text-muted-fg">
              {PIPELINE_LABELS[job.pipeline]} · {formatBytes(job.fileSize)}
              {job.outputWidth ? (
                <>
                  {" · "}
                  {job.inputWidth}×{job.inputHeight} → {job.outputWidth}×
                  {job.outputHeight}
                </>
              ) : null}
              {job.provider ? (
                <>
                  {" · "}
                  <span
                    className={
                      job.provider === "sharp"
                        ? "text-amber-600 dark:text-amber-300"
                        : "text-emerald-600 dark:text-emerald-300"
                    }
                    title={
                      job.provider === "sharp"
                        ? "Algorithmic fallback (no AI provider configured)"
                        : `Real AI: ${job.provider}`
                    }
                  >
                    {job.provider === "replicate"
                      ? "Real-ESRGAN (Replicate)"
                      : job.provider === "hf-space"
                        ? "Real-ESRGAN (HF Space)"
                        : "sharp (algorithmic)"}
                  </span>
                </>
              ) : null}
            </div>
          </div>
          <StatusBadge status={job.status} />
        </div>
        <div className="flex items-center gap-2">
          {isDone ? (
            <Button asChild size="sm" variant="secondary">
              <a href={job.outputUrl} download={`upscaled-${job.fileName}.png`}>
                <Download className="h-4 w-4" />
                Download
              </a>
            </Button>
          ) : job.status === "FAILED" ? (
            <Button size="sm" variant="ghost" disabled>
              <RefreshCw className="h-4 w-4" />
              {job.errorMessage ?? "Failed"}
            </Button>
          ) : (
            <Button size="sm" variant="ghost" disabled>
              <Loader2 className="h-4 w-4 animate-spin" />
              Processing…
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            onClick={() => onDelete(job.id)}
            aria-label="Delete"
          >
            <Trash2 className="h-4 w-4 text-red-500" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: Job["status"] }) {
  if (status === "COMPLETED") return <Badge variant="success">Done</Badge>;
  if (status === "FAILED") return <Badge variant="warn">Failed</Badge>;
  if (status === "PROCESSING") return <Badge variant="info">Processing</Badge>;
  return <Badge variant="outline">{status}</Badge>;
}
