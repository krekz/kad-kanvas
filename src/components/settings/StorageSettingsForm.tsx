import { useQuery } from "@tanstack/react-query";
import { CloudUpload, HardDrive, Server } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button, PendingLabel } from "@/components/ui/button";
import {
  storagePayloadOf,
  storageSaveRequest,
  storageSettingsQueryOptions,
  storageTestRequest,
  storageTestResultSchema,
  type StoragePayload,
  type StorageView,
} from "@/lib/api/queries";
import { cn, errorMessage } from "@/lib/utils";
import { BlobNotice } from "./BlobNotice";
import { S3Fields } from "./S3Fields";

const DRIVER_META: Partial<
  Record<string, { label: string; icon: typeof HardDrive; hint: string }>
> = {
  local: {
    label: "This computer (local disk)",
    icon: HardDrive,
    hint: "No configuration. Files stay in data/uploads.",
  },
  s3: {
    label: "S3 / R2 bucket",
    icon: CloudUpload,
    hint: "Cloudflare R2, AWS S3, or MinIO. Files live in the bucket.",
  },
  "vercel-blob": {
    label: "Vercel Blob",
    icon: Server,
    hint: "Uses your connected Blob store (OIDC or read-write token from the environment).",
  },
};

const CONNECTION_FAILED =
  "Connection failed. Check the endpoint and credentials.";

async function runStorageTest(args: {
  payload: StoragePayload;
  setBusy: (busy: "test" | "save" | null) => void;
  setTestResult: (result: string | null) => void;
}): Promise<void> {
  args.setBusy("test");
  args.setTestResult(null);
  try {
    const res = await storageTestRequest(args.payload);
    if (!res.ok) {
      args.setTestResult(CONNECTION_FAILED);
      return;
    }
    const body: unknown = await res.json().catch(() => ({}));
    const parsed = storageTestResultSchema.safeParse(body);
    const view = parsed.success ? parsed.data : {};
    args.setTestResult(
      view.ok
        ? "Connection works."
        : `Failed: ${view.error ?? view.message ?? "unknown error"}`,
    );
  } catch {
    args.setTestResult(CONNECTION_FAILED);
  } finally {
    args.setBusy(null);
  }
}

async function runStorageSave(args: {
  payload: StoragePayload;
  setBusy: (busy: "test" | "save" | null) => void;
  setSecret: (secret: string) => void;
  refetch: () => Promise<unknown>;
  afterSave?: (() => void) | undefined;
}): Promise<void> {
  args.setBusy("save");
  try {
    const res = await storageSaveRequest(args.payload);
    if (!res.ok) {
      toast.error(await res.text().catch(() => "Save failed"));
      return;
    }
    args.setSecret("");
    await args.refetch();
    toast.success("Storage settings saved");
    args.afterSave?.();
  } catch (e: unknown) {
    toast.error(errorMessage(e, "Save failed"));
  } finally {
    args.setBusy(null);
  }
}

export function StorageSettingsForm({ afterSave }: { afterSave?: () => void }) {
  const { data, isPending, refetch } = useQuery(storageSettingsQueryOptions());
  const [driver, setDriver] = useState<string>("local");
  const [endpoint, setEndpoint] = useState("");
  const [region, setRegion] = useState("");
  const [bucket, setBucket] = useState("");
  const [accessKeyId, setAccessKeyId] = useState("");
  const [secret, setSecret] = useState("");
  const [publicBaseUrl, setPublicBaseUrl] = useState("");
  const [busy, setBusy] = useState<"test" | "save" | null>(null);
  const [testResult, setTestResult] = useState<string | null>(null);

  const [seededFrom, setSeededFrom] = useState<StorageView | undefined>(
    undefined,
  );
  if (data && data !== seededFrom) {
    setSeededFrom(data);
    setDriver(data.driver || data.suggestedDriver || "local");
    setEndpoint(data.s3.endpoint);
    setRegion(data.s3.region);
    setBucket(data.s3.bucket);
    setAccessKeyId(data.s3.accessKeyId);
    setPublicBaseUrl(data.s3.publicBaseUrl);
  }

  const payload = (): StoragePayload =>
    storagePayloadOf({
      driver,
      endpoint,
      region,
      bucket,
      accessKeyId,
      secret,
      publicBaseUrl,
    });

  const test = () =>
    runStorageTest({ payload: payload(), setBusy, setTestResult });
  const save = () =>
    runStorageSave({
      payload: payload(),
      setBusy,
      setSecret,
      refetch: async () => refetch(),
      afterSave,
    });

  if (isPending)
    return (
      <p className="text-sm text-muted-foreground">Loading storage settings.</p>
    );

  const allowed =
    data && data.allowedDrivers.length > 0
      ? data.allowedDrivers
      : [{ id: "local" as const, recommended: false }];

  return (
    <div className="grid gap-1">
      <div
        className={cn(
          "grid gap-1",
          allowed.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3",
        )}
        role="radiogroup"
        aria-label="Storage location"
      >
        {allowed.map((option) => {
          const meta = DRIVER_META[option.id];
          if (!meta) return null;
          const Icon = meta.icon;
          const active = driver === option.id;
          return (
            <button
              aria-checked={active}
              className={cn(
                "grid gap-1 rounded-2xl border p-3 text-left transition-colors",
                active
                  ? "border-primary bg-primary/5 ring-1 ring-primary"
                  : "border-border hover:bg-accent",
              )}
              key={option.id}
              onClick={() => setDriver(option.id)}
              role="radio"
              type="button"
            >
              <span className="flex flex-wrap items-center gap-1 font-medium">
                <Icon size={16} />
                {meta.label}
                {option.recommended && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold tracking-wide text-primary-foreground uppercase">
                    Recommended
                  </span>
                )}
              </span>
              <span className="text-xs text-muted-foreground">{meta.hint}</span>
            </button>
          );
        })}
      </div>

      {driver === "s3" && (
        <S3Fields
          accessKeyId={accessKeyId}
          bucket={bucket}
          busy={busy}
          endpoint={endpoint}
          hasSecret={data?.s3.hasSecret ?? false}
          onAccessKeyId={setAccessKeyId}
          onBucket={setBucket}
          onEndpoint={setEndpoint}
          onPublicBaseUrl={setPublicBaseUrl}
          onRegion={setRegion}
          onSecret={setSecret}
          onTest={() => void test()}
          publicBaseUrl={publicBaseUrl}
          region={region}
          secret={secret}
          testResult={testResult}
        />
      )}

      {driver === "vercel-blob" && (
        <BlobNotice configured={data?.blobConfigured ?? false} />
      )}

      <div className="flex gap-1">
        <Button disabled={busy !== null} onClick={save} type="button">
          {busy === "save" ? (
            <PendingLabel pending widthClassName="w-24" />
          ) : (
            "Save storage settings"
          )}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        Switching storage only affects new uploads. Existing images keep serving
        from where they were stored. Nothing breaks.
      </p>
    </div>
  );
}
