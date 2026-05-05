import Link from "next/link";
import {
  ArrowRight,
  Sparkles,
  Image as ImageIcon,
  Wand2,
  ScanFace,
  Brush,
  Eraser,
  ShieldCheck,
  Smartphone,
  Heart,
  Lock,
  Zap,
  Upload,
  Cpu,
  Settings2,
  Download,
} from "lucide-react";
import { getContent } from "@/lib/content";
import { Button } from "@/components/ui/button";
import { HeroUploader } from "@/components/hero-uploader";

type Hero = {
  eyebrow: string;
  title: string;
  subtitle: string;
};

const HERO_FALLBACK: Hero = {
  eyebrow: "100% free · No credits · No signup",
  title: "AI Upscale Image to 4K — completely free",
  subtitle:
    "Boost photo resolution, fix blur, and restore detail with a one-click AI image upscaler. No credits, no paywalls, no watermarks. Drag, drop, done.",
};

type Tool = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const TOOLS: Tool[] = [
  { href: "/upload?pipeline=UPSCALE_4X", label: "Image Upscaler", icon: ImageIcon },
  { href: "/upload?pipeline=FACE_ENHANCE", label: "Face Enhancer", icon: ScanFace },
  { href: "/upload?pipeline=RESTORE", label: "Old Photo Restoration", icon: Wand2 },
  { href: "/upload?pipeline=SHARPEN", label: "Sharpen Image", icon: Brush },
  { href: "/upload?pipeline=BG_REMOVE", label: "Background Remover", icon: Eraser },
];

type FeatureBlock = {
  title: string;
  body: string;
  before: string;
  after: string;
};

const FEATURES: FeatureBlock[] = [
  {
    title: "Upscale photos without losing detail",
    body: "Most tools just stretch the pixels — that's why your photo gets blurry. Our AI image upscaler reconstructs missing detail so portraits, landscapes, and product shots stay crisp at 2× and 4×.",
    before: "/samples/portrait.jpg",
    after: "/samples/hero-after.jpg",
  },
  {
    title: "Fix pixelated and grainy photos",
    body: "Old phone shots, low-res downloads, screenshots — our enhancer cleans up noise and sharpens fuzzy edges so every detail reads clearly. One click, no sliders to fiddle with.",
    before: "/samples/landscape.jpg",
    after: "/samples/landscape.jpg",
  },
  {
    title: "Boost resolution for logos and graphics",
    body: "Need a high-definition version of a tiny logo or icon? imageupscalar reconstructs sharp edges and clean curves so your branding looks pixel-perfect on big screens, posters, and decks.",
    before: "/samples/art.jpg",
    after: "/samples/art.jpg",
  },
  {
    title: "Sharpen faces and portrait detail",
    body: "Face Enhance restores skin texture, hair strands, and eye sparkle without that plasticky over-smoothed look. Bring back the emotion in family photos and portraits.",
    before: "/samples/portrait.jpg",
    after: "/samples/hero-after.jpg",
  },
  {
    title: "4× output for prints and big screens",
    body: "Push your photo all the way to 4× the original — perfect for posters, gallery prints, and 4K wallpapers — without artifacts, banding, or that fake AI sheen.",
    before: "/samples/pet.jpg",
    after: "/samples/pet.jpg",
  },
];

const USE_CASES = [
  {
    title: "High-quality printing",
    body: "Upscale to 4× before you send a poster to print, so every detail stays sharp at billboard sizes.",
  },
  {
    title: "Better e-commerce photos",
    body: "Make Amazon and Shopify product shots look professional. Sharper photos drive more clicks.",
  },
  {
    title: "AI art & wallpapers",
    body: "Push Midjourney / DALL·E renders to 4K wallpapers and clean up that AI noise instantly.",
  },
  {
    title: "Social media posts",
    body: "Make every Instagram, X, and TikTok post pop. Your phone screenshots deserve to be sharp.",
  },
  {
    title: "Restore family memories",
    body: "Old, grainy photos get a fresh look — increase resolution and restore detail to preserve memories.",
  },
  {
    title: "Fix blurry screenshots & text",
    body: "Tiny screenshots become readable. Sharpen text, UI, and background in a single click.",
  },
];

const HOW_TO_STEPS = [
  {
    icon: Upload,
    title: "Upload your photo",
    body: "Drop a JPG, PNG, or WebP, or paste with Ctrl+V. No signup needed.",
  },
  {
    icon: Cpu,
    title: "AI processing",
    body: "Our pipeline sharpens detail and increases resolution in seconds.",
  },
  {
    icon: Settings2,
    title: "Pick the pipeline",
    body: "2×, 4×, face enhance, sharpen, restore, or background remove.",
  },
  {
    icon: Download,
    title: "Download instantly",
    body: "One-click download — share anywhere, print anywhere.",
  },
];

const WHY_CHOOSE = [
  {
    icon: Heart,
    title: "100% free, no signup",
    body: "We don't hide results behind a login or credit meter. Just open, upload, upscale.",
  },
  {
    icon: Sparkles,
    title: "Up to 4× resolution",
    body: "Reconstruct textures and detail with up to 4× upscaling — print-quality output, free.",
  },
  {
    icon: ScanFace,
    title: "Smart face & detail repair",
    body: "Face Enhance recognizes faces and rebuilds skin texture without the plastic look.",
  },
  {
    icon: Lock,
    title: "Privacy first",
    body: "Files aren't stored unless you sign in. Guest uploads are processed in-memory and discarded.",
  },
  {
    icon: Zap,
    title: "Fast, no queue",
    body: "Most images upscale in 2-5 seconds. Batch up to 20 at a time.",
  },
  {
    icon: Smartphone,
    title: "Works everywhere",
    body: "Nothing to install. Run it from your laptop, your iPad, or your phone — all in the browser.",
  },
];

const FAQ = [
  {
    q: "Is imageupscalar really free?",
    a: "Yes — fully free. No credits, no subscription, no card required. We don't show ads either. The whole tool is MIT-licensed and self-hostable.",
  },
  {
    q: "How big can I upscale?",
    a: "You can go up to 4× the original resolution per upscale. So a 1024×1024 image becomes 4096×4096, perfect for prints and 4K wallpapers.",
  },
  {
    q: "What file formats are supported?",
    a: "JPG, PNG, and WebP — up to 12 MB per file. The output is always a high-quality PNG.",
  },
  {
    q: "Do you store my images?",
    a: "Guest uploads are processed in-memory and never stored. Signed-in users opt in to a private history that they can delete with one click.",
  },
  {
    q: "Why is the result occasionally weaker than imgupscaler.ai?",
    a: "imageupscalar runs an algorithmic multi-stage pipeline by default (free serverless functions can't run a 65MB Real-ESRGAN model). Self-hosters can plug in a Real-ESRGAN backend (Hugging Face Space or Replicate) and the app will route through it automatically.",
  },
  {
    q: "Is there a public API?",
    a: "Yes — see /api-docs. Generate an API key, then POST to /api/v1/upscale with multipart form data. Same pipelines, same rate limits.",
  },
];

export default async function Home() {
  const hero = await getContent<Hero>("hero", HERO_FALLBACK);

  return (
    <>
      {/* Hero */}
      <section className="relative">
        <div className="container pt-12 pb-10 md:pt-20 md:pb-14 animate-fade-in">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-accent/20 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
              <Sparkles className="h-3 w-3" />
              {hero.eyebrow}
            </div>
            <h1 className="mt-5 text-4xl md:text-6xl font-bold tracking-tight">
              <span className="gradient-text">{hero.title}</span>
            </h1>
            <p className="mt-5 max-w-2xl mx-auto text-base md:text-lg text-muted-fg">
              {hero.subtitle}
            </p>
          </div>

          <div className="mt-10 max-w-5xl mx-auto">
            <HeroUploader />
          </div>
        </div>
      </section>

      {/* Tools row */}
      <section className="container pt-2 pb-10">
        <h2 className="text-center text-xl md:text-2xl font-semibold text-fg">
          Explore more AI photo enhancement tools
        </h2>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {TOOLS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-bg-elevated px-4 py-2 text-sm text-fg/85 hover:text-fg hover:border-accent/40 hover:shadow-soft transition-all"
            >
              <Icon className="h-4 w-4 text-accent" />
              {label}
              <ArrowRight className="h-3.5 w-3.5 opacity-60" />
            </Link>
          ))}
        </div>
      </section>

      {/* Alternating feature blocks */}
      <section className="container py-10 md:py-14 space-y-16 md:space-y-24">
        {FEATURES.map((f, i) => (
          <FeatureRow key={f.title} feature={f} reverse={i % 2 === 1} />
        ))}
      </section>

      {/* Use case grid */}
      <section className="container py-14">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-semibold text-fg">
            The best way to upscale, for every project
          </h2>
          <p className="mt-2 text-muted-fg">
            One tool, six pipelines — covering every common photo task.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((u) => (
            <div
              key={u.title}
              className="rounded-2xl border border-border bg-bg-elevated p-6 shadow-soft hover:shadow-md transition-shadow"
            >
              <h3 className="font-semibold text-fg">{u.title}</h3>
              <p className="mt-2 text-sm text-muted-fg">{u.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Mid CTA */}
      <section className="container py-14">
        <div className="rounded-3xl bg-accent-gradient p-8 md:p-12 text-center text-white shadow-soft">
          <h2 className="text-2xl md:text-3xl font-semibold">
            Make your photos sharper today
          </h2>
          <p className="mt-2 text-white/85 max-w-xl mx-auto">
            Don&apos;t let low-quality images hold your work back. Upload
            now — no signup, no payment, no watermark.
          </p>
          <Button
            asChild
            size="lg"
            variant="secondary"
            className="mt-6 bg-white text-accent hover:bg-white/95"
          >
            <Link href="/upload">
              Upload an image
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* How to */}
      <section className="container py-14">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-semibold text-fg">
            How to upscale an image online for free
          </h2>
          <p className="mt-2 text-muted-fg">
            Four steps to high-resolution photos.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {HOW_TO_STEPS.map((s, idx) => (
            <div
              key={s.title}
              className="relative rounded-2xl border border-border bg-bg-elevated p-6 shadow-soft"
            >
              <div className="absolute -top-3 left-6 inline-flex items-center justify-center rounded-full bg-accent text-white text-xs font-semibold h-7 px-3">
                {String(idx + 1).padStart(2, "0")}
              </div>
              <s.icon className="h-6 w-6 text-accent" />
              <h3 className="mt-3 font-semibold text-fg">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-fg">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Why choose */}
      <section className="container py-14">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-semibold text-fg">
            Why choose imageupscalar?
          </h2>
          <p className="mt-2 text-muted-fg">
            All the tools, none of the bullshit. Open source so you can read the
            code yourself.
          </p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {WHY_CHOOSE.map((w) => (
            <div
              key={w.title}
              className="rounded-2xl border border-border bg-bg-elevated p-6 shadow-soft"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-accent/10 text-accent">
                <w.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-fg">{w.title}</h3>
              <p className="mt-1.5 text-sm text-muted-fg">{w.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="container py-14">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-2xl md:text-3xl font-semibold text-fg">
            Frequently asked questions
          </h2>
          <p className="mt-2 text-muted-fg">
            Everything you need to know about the AI image upscaler.
          </p>
        </div>
        <div className="mt-8 max-w-3xl mx-auto">
          {FAQ.map((item) => (
            <details
              key={item.q}
              className="group border-b border-border py-4 first:border-t first:pt-5"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-fg font-medium">
                <span>{item.q}</span>
                <span className="text-muted-fg group-open:rotate-180 transition-transform">
                  ⌄
                </span>
              </summary>
              <p className="mt-3 text-sm text-muted-fg">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Trust strip */}
      <section className="container pb-14">
        <div className="rounded-2xl border border-border bg-bg-elevated p-6 grid sm:grid-cols-3 gap-6 text-center text-sm text-muted-fg">
          <div className="flex items-center justify-center gap-2">
            <ShieldCheck className="h-4 w-4 text-accent" /> Privacy-first
          </div>
          <div className="flex items-center justify-center gap-2">
            <Heart className="h-4 w-4 text-accent" /> Free forever
          </div>
          <div className="flex items-center justify-center gap-2">
            <Smartphone className="h-4 w-4 text-accent" /> Works on any device
          </div>
        </div>
      </section>
    </>
  );
}

function FeatureRow({
  feature,
  reverse,
}: {
  feature: FeatureBlock;
  reverse: boolean;
}) {
  return (
    <div
      className={`grid items-center gap-8 lg:gap-14 lg:grid-cols-2 ${
        reverse ? "lg:[&>div:first-child]:order-2" : ""
      }`}
    >
      <div className="rounded-2xl overflow-hidden border border-border shadow-soft bg-bg-subtle">
        {/* Use compare slider via dynamic import-free path: just plain image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={feature.after}
          alt={feature.title}
          className="w-full aspect-[4/3] object-cover"
        />
      </div>
      <div>
        <h3 className="text-2xl md:text-3xl font-semibold tracking-tight text-fg">
          {feature.title}
        </h3>
        <p className="mt-3 text-base text-muted-fg max-w-prose">
          {feature.body}
        </p>
        <Button asChild size="sm" variant="outline" className="mt-5">
          <Link href="/upload">
            Try it now
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </div>
  );
}
