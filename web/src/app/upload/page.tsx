import { getEnabledPipelinesSafe, getLimitsSafe } from "@/lib/content";
import { UploadStudio } from "@/components/upload-studio";

export const metadata = { title: "Upload" };

export default async function UploadPage() {
  const [enabled, limits] = await Promise.all([
    getEnabledPipelinesSafe(),
    getLimitsSafe(),
  ]);
  return (
    <section className="container py-10">
      <h1 className="text-3xl font-semibold mb-1">Upload images</h1>
      <p className="text-muted-fg mb-8">
        Drop up to {limits.maxBatchUser} images at once. Each one is processed
        independently in the background.
      </p>
      <UploadStudio enabled={enabled} limits={limits} />
    </section>
  );
}
