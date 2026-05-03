import { prisma } from "@/lib/prisma";
import { ContentEditor } from "@/components/admin/content-editor";

export const dynamic = "force-dynamic";

export default async function AdminContent() {
  const blocks = await prisma.contentBlock.findMany({
    orderBy: { key: "asc" },
  });
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Site content</h1>
        <p className="text-muted-fg">
          Edit hero, SEO, and footer copy. Each block is JSON; save to publish.
        </p>
      </div>
      <div className="space-y-4">
        {blocks.map((b) => (
          <ContentEditor
            key={b.key}
            initialKey={b.key}
            initialData={b.data as Record<string, unknown>}
          />
        ))}
        <ContentEditor initialKey="" initialData={{}} isNew />
      </div>
    </div>
  );
}
