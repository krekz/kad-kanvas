# Image storage

kad-kanvas stores uploaded images in one backend per deployment. You choose
during first-time setup, after creating the admin account. You can change the
choice any time in Settings under Image storage. Switching affects only new
uploads. Existing images keep serving from the backend that holds them,
because every image asset records its backend.

Canvas data stores only the file name, such as `/api/files/abc123.webp`. It
never stores a vendor URL. The server resolves each file name to its backend
at request time. Moving backends never breaks saved cards.

## Drivers by environment

The selectable drivers depend on where kad-kanvas runs.

| Driver                            | On Vercel                                                              | Self-hosted (Docker or bun) |
| --------------------------------- | ---------------------------------------------------------------------- | --------------------------- |
| Vercel Blob                       | Recommended. Created in the Vercel dashboard. No credentials to paste. | Not offered.                |
| S3-compatible (R2, AWS S3, MinIO) | Allowed.                                                               | Recommended.                |
| Local disk                        | Not offered. The function filesystem is ephemeral.                     | Allowed. Zero config.       |

Detection is automatic. The `VERCEL` env var switches the rules. The setup
wizard and Settings page show only the drivers your environment allows. The
recommended driver carries a badge.

| Driver        | Config                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Local disk    | None. Files live in `UPLOAD_DIR` (default `data/uploads`).                                                                           |
| S3-compatible | Endpoint, region (`auto` for R2), bucket, access key, secret, optional public base URL.                                              |
| Vercel Blob   | Connect a public Blob store to the Vercel project. Authentication comes from the environment: OIDC, or an optional read-write token. |

## Configuration lives in the app

Storage is configured in kad-kanvas itself: the first-time setup wizard and
Settings under Image storage. Environment variables do not configure storage.
There is no `STORAGE_DRIVER` or `S3_*` override. One place to look means no hidden env value silently overrides what
the UI shows. Database settings survive every deployment mode. The
database is persistent in every place kad-kanvas runs.

Driver selection still depends on the environment. On Vercel the app
offers Blob and S3 only, with Blob recommended. Self-hosted installs
offer S3, recommended, and local disk. The app detects the environment.
You do not configure this.

The only storage-related env var read at boot is the platform-injected
`BLOB_READ_WRITE_TOKEN` fallback on Vercel. Use OpenID Connect instead. Vercel injects `BLOB_STORE_ID` and
`VERCEL_OIDC_TOKEN`. See
`.env.example` for self-hosting and `.env.example.vercel` for PaaS.

Only `POSTGRES_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, and
`RSVP_RECEIPT_SECRET` belong in env for a UI-configured deployment.

## Credential security

The S3 secret key is encrypted at rest with AES-256-GCM. The key derives from
`BETTER_AUTH_SECRET`. The API never returns the secret. Settings shows only
that a secret is saved. Rotating `BETTER_AUTH_SECRET` requires re-entering
storage credentials.

## Bucket setup notes

- Public read. Invitation images are public by design. Use a public-read
  bucket, or a custom domain in front of one, with unguessable object keys.
  kad-kanvas generates 12-character random names. Never use presigned URLs
  for guest images. Presigned URLs expire within 7 days and would break
  printed QR codes.
- R2. Endpoint `https://<account-id>.r2.cloudflarestorage.com`, region
  `auto`, bucket-scoped token with Object Read and Write access. Free tier:
  10 GB storage and free egress.
- MinIO in Docker. Run `docker compose --profile s3 up -d`. Use endpoint
  `http://minio:9000` from inside Compose, or `http://localhost:9000` from
  the host. Create the `kad-kanvas` bucket in the MinIO console. Set it to
  public read.
- CORS. Direct browser-to-bucket uploads need Cross-origin resource sharing (CORS) rules. kad-kanvas proxies
  uploads through the server, so no bucket CORS is required.

## Migration between backends

Copy objects from the old backend to the new one. Keep the same file names.
Tools such as `mc mirror`, `rclone`, or `aws s3 sync` work for S3-compatible
stores. Then switch the driver in Settings. Canvas stores file names only,
so no card data changes.
