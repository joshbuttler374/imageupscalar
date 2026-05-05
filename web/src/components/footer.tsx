import Link from "next/link";
import { ImageUp } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border bg-bg-elevated/40 mt-24">
      <div className="container py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm text-muted-fg">
        <div className="lg:col-span-1">
          <div className="flex items-center gap-2">
            <div className="grid h-7 w-7 place-items-center rounded-lg bg-accent-gradient">
              <ImageUp className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="font-semibold text-fg">imageupscalar</span>
          </div>
          <p className="mt-3 max-w-xs">
            Free AI image upscaler. Boost photos to 4× without losing detail.
            No paywalls, no credits, no ads.
          </p>
          <ul className="mt-4 flex flex-wrap gap-2 text-xs">
            <li className="rounded-full border border-border bg-bg-subtle px-2.5 py-1 text-fg/80">
              100% free
            </li>
            <li className="rounded-full border border-border bg-bg-subtle px-2.5 py-1 text-fg/80">
              No sign-up
            </li>
            <li className="rounded-full border border-border bg-bg-subtle px-2.5 py-1 text-fg/80">
              No watermark
            </li>
          </ul>
        </div>

        <div>
          <div className="text-fg font-semibold mb-3">Tools</div>
          <ul className="space-y-2">
            <li>
              <Link className="hover:text-fg transition-colors" href="/upload">
                Image Upscaler
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-fg transition-colors"
                href="/upload?pipeline=FACE_ENHANCE"
              >
                Face Enhancer
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-fg transition-colors"
                href="/upload?pipeline=RESTORE"
              >
                Old Photo Restoration
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-fg transition-colors"
                href="/upload?pipeline=SHARPEN"
              >
                Sharpen Image
              </Link>
            </li>
            <li>
              <Link
                className="hover:text-fg transition-colors"
                href="/upload?pipeline=BG_REMOVE"
              >
                Background Remover
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-fg font-semibold mb-3">Resources</div>
          <ul className="space-y-2">
            <li>
              <Link
                className="hover:text-fg transition-colors"
                href="/api-docs"
              >
                Public API
              </Link>
            </li>
            <li>
              <Link className="hover:text-fg transition-colors" href="/history">
                History
              </Link>
            </li>
            <li>
              <a
                className="hover:text-fg transition-colors"
                href="https://github.com/joshbuttler374/imageupscalar"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </li>
            <li>
              <Link className="hover:text-fg transition-colors" href="/login">
                Sign in
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <div className="text-fg font-semibold mb-3">Why imageupscalar?</div>
          <ul className="space-y-2">
            <li>No credits, ever</li>
            <li>4× upscale on free tier</li>
            <li>Batch up to 20 images</li>
            <li>Open source &amp; self-hostable</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border py-5 text-center text-xs text-muted-fg">
        © {new Date().getFullYear()} imageupscalar — MIT licensed. No
        affiliation with imgupscaler.ai.
      </div>
    </footer>
  );
}
