import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { Banner } from "@/components/banner";
import { getActiveBanner, getContent } from "@/lib/content";
import { Providers } from "@/components/providers";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getContent<{ title: string; description: string }>("seo.home", {
    title: "imageupscalar — Free AI Image Upscaler",
    description:
      "Free AI image upscaler with 2× / 4× zoom, face restoration, background removal, and old-photo repair.",
  });
  return {
    title: { default: seo.title, template: "%s · imageupscalar" },
    description: seo.description,
    metadataBase: new URL(
      process.env.NEXTAUTH_URL ?? "http://localhost:3000",
    ),
    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "website",
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const banner = await getActiveBanner();
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">
        <Providers>
          {banner ? (
            <Banner
              message={banner.message}
              href={banner.href ?? undefined}
              variant={banner.variant as "info" | "warn" | "success"}
            />
          ) : null}
          <Nav />
          <main className="min-h-[calc(100vh-200px)]">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
