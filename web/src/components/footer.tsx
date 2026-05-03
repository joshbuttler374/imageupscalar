import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-border/80 mt-24">
      <div className="container py-10 grid sm:grid-cols-3 gap-8 text-sm text-muted-fg">
        <div>
          <div className="font-semibold text-white">imageupscalar</div>
          <p className="mt-2 max-w-xs">
            Free AI image upscaling. No paywalls, no credits, no ads.
            Self-hostable under the MIT license.
          </p>
        </div>
        <div>
          <div className="text-white font-medium mb-2">Product</div>
          <ul className="space-y-1.5">
            <li><Link className="hover:text-white" href="/upload">Upload</Link></li>
            <li><Link className="hover:text-white" href="/history">History</Link></li>
            <li><Link className="hover:text-white" href="/api-docs">API</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-white font-medium mb-2">Resources</div>
          <ul className="space-y-1.5">
            <li>
              <a
                className="hover:text-white"
                href="https://github.com/joshbuttler374/imageupscalar"
                target="_blank"
                rel="noreferrer"
              >
                GitHub
              </a>
            </li>
            <li><Link className="hover:text-white" href="/login">Sign in</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border/80 py-4 text-center text-xs text-muted-fg">
        © {new Date().getFullYear()} imageupscalar — MIT.
      </div>
    </footer>
  );
}
