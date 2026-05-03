import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata = { title: "API documentation" };

export default function ApiDocs() {
  return (
    <section className="container py-10 max-w-4xl">
      <h1 className="text-3xl font-semibold">Developer API</h1>
      <p className="text-muted-fg mt-2">
        A simple REST API for upscaling, face restoration, background removal,
        old-photo restoration, and sharpening. Authenticate with an API key.
      </p>

      <div className="mt-6 flex gap-2">
        <Button asChild>
          <Link href="/account/api-keys">Manage API keys</Link>
        </Button>
        <Button asChild variant="outline">
          <a
            target="_blank"
            href="/api/v1/openapi.json"
            rel="noreferrer"
          >
            OpenAPI spec
          </a>
        </Button>
      </div>

      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Authentication</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-fg">
          <p>
            Pass your key as a Bearer token. Keys start with <code>iuk_</code>.
          </p>
          <pre className="rounded-md bg-black/40 p-3 text-xs overflow-auto">
{`Authorization: Bearer iuk_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`}
          </pre>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>POST /api/v1/upscale</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-fg">
          <p>Submit an image. Returns a job ID immediately.</p>
          <pre className="rounded-md bg-black/40 p-3 text-xs overflow-auto">
{`curl -X POST https://your-host/api/v1/upscale \\
  -H "Authorization: Bearer iuk_xxx" \\
  -F "file=@photo.jpg" \\
  -F "pipeline=UPSCALE_4X"

# => { "id": "clxyz...", "status": "PENDING" }`}
          </pre>
          <p>
            Pipelines: <code>UPSCALE_2X</code>, <code>UPSCALE_4X</code>,{" "}
            <code>FACE_ENHANCE</code>, <code>BG_REMOVE</code>,{" "}
            <code>RESTORE</code>, <code>SHARPEN</code>.
          </p>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>GET /api/v1/status/{`{id}`}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-fg">
          <pre className="rounded-md bg-black/40 p-3 text-xs overflow-auto">
{`curl https://your-host/api/v1/status/clxyz \\
  -H "Authorization: Bearer iuk_xxx"

# => {
#   "id": "clxyz",
#   "status": "COMPLETED",
#   "output_url": "https://your-host/api/v1/download/clxyz"
# }`}
          </pre>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>GET /api/v1/download/{`{id}`}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm text-muted-fg">
          <p>Streams the processed image bytes.</p>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Rate limits</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-muted-fg">
          <p>
            Default: <strong>1,000</strong> requests per hour per API key.
          </p>
          <p>
            Limits are returned via <code>X-RateLimit-*</code> headers.
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
