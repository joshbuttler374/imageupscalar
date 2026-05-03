"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

type Job = {
  id: string;
  status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED" | "DELETED";
  pipeline: Pipeline;
  inputUrl?: string;
  outputUrl?: string;
  errorMessage?: string;
  createdAt: string;
  fileName: string;
  fileSize: number;
};

const PIPELINE_LABELS: Record<Pipeline, string> = {
  UPSCALE_2X: "2× Upscale",
  UPSCALE_4X: "4× Upscale",
  FACE_ENHANCE: "Face Enhancement (GFPGAN)",
  BG_REMOVE: "Background Remover",
  RESTORE: "Old Photo Restoration",
  SHARPEN: "Sharpen",
};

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
      const created: Job[] = [];
      try {
        for (const file of accepted) {
          const fd = new FormData();
          fd.set("file", file);
          fd.set("pipeline", pipeline);
          const res = await fetch("/api/jobs", { method: "POST", body: fd });
          if (!res.ok) {
            const msg = await res.text();
            setError(`Upload failed: ${msg}`);
            continue;
          }
          const job = (await res.json()) as Job;
          created.push(job);
        }
        setJobs((prev) => [...created, ...prev]);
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

  // Poll active jobs
  useEffect(() => {
    const active = jobs.filter(
      (j) => j.status === "PENDING" || j.status === "PROCESSING",
    );
    if (active.length === 0) return;
    const interval = setInterval(async () => {
      const ids = active.map((j) => j.id).join(",");
      try {
        const res = await fetch(`/api/jobs/poll?ids=${ids}`, { cache: "no-store" });
        if (!res.ok) return;
        const updates = (await res.json()) as Job[];
        setJobs((prev) =>
          prev.map((j) => updates.find((u) => u.id === j.id) ?? j),
        );
      } catch {
        // ignore transient
      }
    }, 1500);
    return () => clearInterval(interval);
  }, [jobs]);

  async function deleteJob(id: string) {
    setJobs((prev) =>
      prev.map((j) => (j.id === id ? { ...j, status: "DELETED" } : j)),
    );
    await fetch(`/api/jobs/${id}`, { method: "DELETE" });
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
              <span className="text-white">{limits.maxBatchUser}</span> images
              per submit.
            </div>
            <div>
              <Badge variant="outline">Max size</Badge>{" "}
              <span className="text-white">{limits.maxFileSizeMb} MB</span> per
              file.
            </div>
            <div>
              <Badge variant="outline">Rate</Badge>{" "}
              <span className="text-white">{limits.userPerHour}</span>/hr signed
              in,{" "}
              <span className="text-white">{limits.guestPerHour}</span>/hr guest.
            </div>
          </div>

          {error ? (
            <div className="flex gap-2 items-start text-xs text-amber-300">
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
              : "border-border-strong bg-bg-elevated/50 hover:bg-bg-elevated",
          )}
        >
          <input {...getInputProps()} />
          <div className="grid h-14 w-14 place-items-center mx-auto rounded-xl bg-accent-gradient shadow-glow">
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
      <div className="aspect-video w-full overflow-hidden rounded-t-xl bg-black/40">
        {isDone && job.inputUrl ? (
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
        ) : job.inputUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={job.inputUrl}
            alt={job.fileName}
            className="h-full w-full object-cover opacity-70"
          />
        ) : (
          <div className="h-full w-full shimmer" />
        )}
      </div>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-sm font-medium text-white">
              {job.fileName}
            </div>
            <div className="text-xs text-muted-fg">
              {PIPELINE_LABELS[job.pipeline]} · {formatBytes(job.fileSize)}
            </div>
          </div>
          <StatusBadge status={job.status} />
        </div>
        <div className="flex items-center gap-2">
          {isDone ? (
            <Button asChild size="sm" variant="secondary">
              <a href={job.outputUrl} download>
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
            <Trash2 className="h-4 w-4 text-red-400" />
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
  if (status === "DELETED") return <Badge>Deleted</Badge>;
  return <Badge variant="outline">Queued</Badge>;
}
