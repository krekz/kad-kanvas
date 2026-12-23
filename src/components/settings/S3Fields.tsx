import { Button, PendingLabel } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function S3Fields({
  endpoint,
  region,
  bucket,
  publicBaseUrl,
  accessKeyId,
  secret,
  hasSecret,
  busy,
  testResult,
  onEndpoint,
  onRegion,
  onBucket,
  onPublicBaseUrl,
  onAccessKeyId,
  onSecret,
  onTest,
}: {
  endpoint: string;
  region: string;
  bucket: string;
  publicBaseUrl: string;
  accessKeyId: string;
  secret: string;
  hasSecret: boolean;
  busy: "test" | "save" | null;
  testResult: string | null;
  onEndpoint: (v: string) => void;
  onRegion: (v: string) => void;
  onBucket: (v: string) => void;
  onPublicBaseUrl: (v: string) => void;
  onAccessKeyId: (v: string) => void;
  onSecret: (v: string) => void;
  onTest: () => void;
}) {
  return (
    <div className="grid gap-1 rounded-2xl border border-border p-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="s3-endpoint">Endpoint URL</FieldLabel>
        <Input
          id="s3-endpoint"
          onChange={(e) => onEndpoint(e.target.value)}
          placeholder="https://<account-id>.r2.cloudflarestorage.com"
          value={endpoint}
        />
        <FieldDescription>
          Cloudflare R2, AWS S3, or self-hosted MinIO (e.g. http://minio:9000 in
          Docker). Account endpoint only, without the bucket name.
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="s3-region">Region</FieldLabel>
        <Input
          id="s3-region"
          onChange={(e) => onRegion(e.target.value)}
          placeholder="auto"
          value={region}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="s3-bucket">Bucket</FieldLabel>
        <Input
          id="s3-bucket"
          onChange={(e) => onBucket(e.target.value)}
          placeholder="kad-kanvas"
          value={bucket}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="s3-public">Public base URL (optional)</FieldLabel>
        <Input
          id="s3-public"
          onChange={(e) => onPublicBaseUrl(e.target.value)}
          placeholder="https://files.example.com"
          value={publicBaseUrl}
        />
        <FieldDescription>
          Custom domain serving the bucket. Leave empty to serve through
          kad-kanvas.
        </FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor="s3-key">Access key ID</FieldLabel>
        <Input
          id="s3-key"
          onChange={(e) => onAccessKeyId(e.target.value)}
          value={accessKeyId}
        />
      </Field>
      <Field>
        <FieldLabel htmlFor="s3-secret">Secret access key</FieldLabel>
        <Input
          id="s3-secret"
          onChange={(e) => onSecret(e.target.value)}
          placeholder={
            hasSecret ? "Saved. Leave blank to keep it." : "Paste secret key"
          }
          type="password"
          value={secret}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-1 sm:col-span-2">
        <Button
          disabled={busy !== null}
          onClick={onTest}
          type="button"
          variant="outline"
        >
          {busy === "test" ? <PendingLabel pending /> : "Test connection"}
        </Button>
        {testResult && (
          <span className="text-sm text-muted-foreground" role="status">
            {testResult}
          </span>
        )}
      </div>
    </div>
  );
}
