import { prisma } from "@/lib/prisma";
import { BannerEditor } from "@/components/admin/banner-editor";

export const dynamic = "force-dynamic";

export default async function AdminBanners() {
  const banner = await prisma.banner.findFirst({
    where: { id: "default-banner" },
  });
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Site banner</h1>
      <p className="text-muted-fg">
        Show a single announcement strip on every page. Toggle to publish.
      </p>
      <BannerEditor
        initial={
          banner ?? {
            id: "default-banner",
            message: "",
            href: null,
            variant: "info",
            enabled: false,
          }
        }
      />
    </div>
  );
}
