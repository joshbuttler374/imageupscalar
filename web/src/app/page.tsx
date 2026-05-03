import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getContent, getFeatures, getExamples } from "@/lib/content";
import { FeatureGrid } from "@/components/feature-grid";
import { ExampleGallery } from "@/components/example-gallery";
import { Button } from "@/components/ui/button";

type Hero = {
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaPrimary: { label: string; href: string };
  ctaSecondary: { label: string; href: string };
};

type FooterCta = {
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
};

const HERO_FALLBACK: Hero = {
  eyebrow: "100% free, no credits, no paywalls",
  title: "Upscale images with AI — without the bullshit.",
  subtitle:
    "Drag, drop, done. 2× / 4× upscaling, face restoration, background removal, and old-photo repair. No login required.",
  ctaPrimary: { label: "Upload an image", href: "/upload" },
  ctaSecondary: { label: "Read the API docs", href: "/api-docs" },
};

const FOOTER_CTA_FALLBACK: FooterCta = {
  title: "Ready to upscale?",
  body: "Try it now. Guest mode included — no signup required.",
  ctaLabel: "Upload an image",
  ctaHref: "/upload",
};

export default async function Home() {
  const [hero, features, examples, footerCta] = await Promise.all([
    getContent<Hero>("hero", HERO_FALLBACK),
    getFeatures(),
    getExamples(),
    getContent<FooterCta>("cta.footer", FOOTER_CTA_FALLBACK),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container pt-20 pb-16 md:pt-28 md:pb-24 text-center animate-fade-in">
          <div className="inline-flex items-center rounded-full border border-border-strong bg-bg-elevated/60 px-3 py-1 text-xs text-white/80">
            {hero.eyebrow}
          </div>
          <h1 className="mt-6 text-4xl md:text-6xl font-bold tracking-tight">
            <span className="gradient-text">{hero.title}</span>
          </h1>
          <p className="mt-5 max-w-2xl mx-auto text-base md:text-lg text-muted-fg">
            {hero.subtitle}
          </p>
          <div className="mt-8 flex items-center justify-center gap-3 flex-wrap">
            <Button asChild size="lg">
              <Link href={hero.ctaPrimary.href}>
                {hero.ctaPrimary.label}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <Link href={hero.ctaSecondary.href}>{hero.ctaSecondary.label}</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container py-16">
        <h2 className="text-2xl md:text-3xl font-semibold text-center">
          Everything you'd expect, plus the parts everyone else hides behind
          paywalls.
        </h2>
        <p className="text-center text-muted-fg mt-2 max-w-xl mx-auto">
          Every pipeline ships with the tool — manage them from the admin CMS.
        </p>
        <div className="mt-10">
          <FeatureGrid features={features} />
        </div>
      </section>

      {/* Examples */}
      {examples.length > 0 ? (
        <section className="container py-16">
          <h2 className="text-2xl md:text-3xl font-semibold text-center">
            Before & after, in your browser.
          </h2>
          <p className="text-center text-muted-fg mt-2">
            Drag the slider on any pair to compare.
          </p>
          <div className="mt-10">
            <ExampleGallery examples={examples} />
          </div>
        </section>
      ) : null}

      {/* Footer CTA */}
      <section className="container py-20 text-center">
        <div className="glass rounded-2xl p-10 max-w-2xl mx-auto">
          <h3 className="text-2xl md:text-3xl font-semibold">{footerCta.title}</h3>
          <p className="text-muted-fg mt-2">{footerCta.body}</p>
          <Button asChild size="lg" className="mt-6">
            <Link href={footerCta.ctaHref}>
              {footerCta.ctaLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
