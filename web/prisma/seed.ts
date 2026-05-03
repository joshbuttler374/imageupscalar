import { PrismaClient, Pipeline } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // ---- Hero & landing copy ----
  await prisma.contentBlock.upsert({
    where: { key: "hero" },
    update: {},
    create: {
      key: "hero",
      data: {
        eyebrow: "100% free, no credits, no paywalls",
        title: "Upscale images with AI — without the bullshit.",
        subtitle:
          "Drag, drop, done. 2× and 4× upscaling, face restoration, background removal, and old-photo repair. No login required, batches up to 20.",
        ctaPrimary: { label: "Upload an image", href: "/upload" },
        ctaSecondary: { label: "Read the API docs", href: "/api-docs" },
      },
    },
  });

  await prisma.contentBlock.upsert({
    where: { key: "seo.home" },
    update: {},
    create: {
      key: "seo.home",
      data: {
        title: "imageupscalar — Free AI Image Upscaler",
        description:
          "Free AI image upscaler with 2× and 4× zoom, face enhancement, background removal, and old-photo restoration. No credits, no paywalls.",
      },
    },
  });

  await prisma.contentBlock.upsert({
    where: { key: "cta.footer" },
    update: {},
    create: {
      key: "cta.footer",
      data: {
        title: "Ready to upscale?",
        body: "Try it now. Guest mode included — no signup required.",
        ctaLabel: "Upload an image",
        ctaHref: "/upload",
      },
    },
  });

  // ---- Features grid ----
  const features = [
    {
      slug: "upscale",
      title: "2× / 4× Upscaling",
      description:
        "Real-ESRGAN reconstructs detail rather than just interpolating — sharper edges, better textures.",
      icon: "Sparkles",
      order: 0,
    },
    {
      slug: "face",
      title: "Face Enhancement",
      description:
        "GFPGAN runs *after* the upscale to fix waxy skin and restore realistic facial detail without bias.",
      icon: "Smile",
      order: 1,
    },
    {
      slug: "bg",
      title: "Background Remover",
      description:
        "rembg (U²-Net) for instant transparent PNGs — perfect for product photos and avatars.",
      icon: "Scissors",
      order: 2,
    },
    {
      slug: "restore",
      title: "Old-Photo Restoration",
      description:
        "Repair scratches, fading, and noise on vintage scans, then optionally re-colorize with DeOldify.",
      icon: "ImagePlus",
      order: 3,
    },
    {
      slug: "sharpen",
      title: "Sharpening",
      description:
        "A standalone unsharp-mask pass for slightly soft photos that don't need a full upscale.",
      icon: "Focus",
      order: 4,
    },
    {
      slug: "batch",
      title: "Batch Processing",
      description:
        "Drop up to 20 images at once. Each one runs in parallel on the worker queue.",
      icon: "Layers",
      order: 5,
    },
  ];
  for (const f of features) {
    await prisma.feature.upsert({
      where: { slug: f.slug },
      update: f,
      create: f,
    });
  }

  // ---- Banner (off by default) ----
  await prisma.banner.upsert({
    where: { id: "default-banner" },
    update: {},
    create: {
      id: "default-banner",
      message: "Welcome to imageupscalar — 100% free, no credits.",
      enabled: false,
    },
  });

  // ---- Pipeline toggles (Settings) ----
  await prisma.setting.upsert({
    where: { key: "pipelines.enabled" },
    update: {},
    create: {
      key: "pipelines.enabled",
      value: {
        UPSCALE_2X: true,
        UPSCALE_4X: true,
        FACE_ENHANCE: true,
        // Disabled by default: BG_REMOVE requires the self-hosted FastAPI
        // backend with the [ai] extras (rembg). Toggle in /admin/pipelines
        // once the worker is wired up.
        BG_REMOVE: false,
        RESTORE: true,
        SHARPEN: true,
      } satisfies Record<Pipeline, boolean>,
    },
  });

  await prisma.setting.upsert({
    where: { key: "limits" },
    update: {},
    create: {
      key: "limits",
      value: {
        guestPerHour: 20,
        userPerHour: 200,
        apiPerHour: 1000,
        maxBatchGuest: 10,
        maxBatchUser: 20,
        maxFileSizeMb: 25,
      },
    },
  });

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
