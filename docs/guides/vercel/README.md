# Deploy kad-kanvas on Vercel

## Table of Contents

- [Requirements](#requirements)
- [Step 1. Get the code into GitHub](#step-1-get-the-code-into-github)
  - [Option A. Fork this repository](#option-a-fork-this-repository)
  - [Option B. Upload a project folder](#option-b-upload-a-project-folder)
- [Step 2. Create the Vercel project](#step-2-create-the-vercel-project)
- [Step 3. Connect Postgres](#step-3-connect-postgres)
- [Step 4. Override the Vercel Build Command](#step-4-override-the-vercel-build-command)
- [Step 5. Add Vercel environment variables](#step-5-add-vercel-environment-variables)
- [Step 6. Create and connect Vercel Blob storage](#step-6-create-and-connect-vercel-blob-storage)
  - [Alternative. S3-compatible storage instead of Blob](#alternative-s3-compatible-storage-instead-of-blob)
- [Step 7. Attach a custom domain (optional)](#step-7-attach-a-custom-domain-optional)
- [Step 8. Redeploy](#step-8-redeploy)
- [Step 9. First-time app setup](#step-9-first-time-app-setup)
- [Troubleshooting](#troubleshooting)
- [Updating later](#updating-later)
- [References](#references)

## Requirements

- A [Vercel account](https://vercel.com/signup)
- A [GitHub account](https://github.com) if you want Git-based deployments
- Optional: a custom domain

You do not need to buy a domain to use `*.vercel.app`.

## Step 1. Get the code into GitHub

Choose one method.

### Option A. Fork this repository

1. Fork the repository to your GitHub account, **or** push your own copy to GitHub.
2. Make sure the branch you want to deploy is pushed.

### Option B. Upload a project folder

If you are not using GitHub:

1. Download/clone this project locally.
2. In Vercel, choose **Add New**, then **Project**.
3. Use the upload/import flow offered for a local folder/archive.
4. Continue with the same project settings below.

Git import triggers a deployment on every later push. Use it when you can.

## Step 2. Create the Vercel project

1. Go to [vercel.com/new](https://vercel.com/new).
2. Select **Import Git Repository** and choose your kad-kanvas repository.
3. Set **Framework Preset** to **Nitro**. Pick TanStack Start if Nitro is not offered.
4. Click **Deploy**.

> [!WARNING]
> Expect the first deployment to fail. The production environment variables and storage connections do not exist yet. Proceed to next step.

## Step 3. Connect Postgres

1. Open the project in Vercel.
2. Go to **Storage**.
3. Select a Postgres provider such as Neon or Supabase.
4. Create/provision the database and connect it to this project.
5. Confirm that Vercel injects the provider connection variables into the project.

## Step 4. Override the Vercel Build Command

Before adding environment variables, tell Vercel to build **and** migrate:

1. Open **Project**, then **Settings**, then **Build and Deployment**.
2. Find **Build Command** and enable its override/custom setting.
3. Replace the detected command with:

```bash
bun run deploy
```

4. Save the setting.

## Step 5. Add Vercel environment variables

Open **Project**, then **Settings**, then **Environment Variables**.

```env
# Required secrets. Generate each one separately with: openssl rand -hex 32
# No terminal? randomkeygen.com (64-character hex) works too.
BETTER_AUTH_SECRET=change-me-openssl-rand-hex-32
RSVP_RECEIPT_SECRET=change-me-openssl-rand-hex-32

# Required in production. Your Vercel URL or custom domain.
# Must start with 'https'
BETTER_AUTH_URL=https://your-project.vercel.app or https://yourdomain.com
```

> [!NOTE]
> Make sure to setup custom domain configuration in the vercel dashboard if you wish to use your own domain. Look step 7

## Step 6. Create and connect Vercel Blob storage

Kad-kanvas uploads images to Vercel Blob when the storage driver is
`vercel-blob`. Create a public store. Finished invitations and their images
are publicly readable.

1. Open **Project**, then **Storage**.
2. Select **Create Database / Storage**, then **Blob**. The label
   differs by dashboard version.
3. Choose the region closest to your users.
4. Set access to **Public**.
5. Name the store, for example `kad-kanvas`.
6. Connect it to this Vercel project for Production and Preview.
7. If the dashboard offers **Add a read-write token env var to this connection**,
   select it. The connection then adds `BLOB_READ_WRITE_TOKEN`. You can
   use that token locally. It also works as a fallback.
8. Continue/create and connect the store.

### Alternative. S3-compatible storage instead of Blob

Blob is recommended on Vercel. You connect it once in the dashboard
and paste no credentials. You can use your own bucket instead.
Cloudflare R2, AWS S3, MinIO, and any other S3-compatible store work:

1. Create a public-read bucket (or a public custom domain in front of it).
2. In the deployed app, open **Settings**, then **Image storage**, then **S3 / R2 bucket**.
3. Fill in endpoint, region, bucket, and keys, then use **Test connection**
   before saving. Treat bucket credentials as secrets.

## Step 7. Attach a custom domain (optional)

Skip this step if `*.vercel.app` is enough.

1. Open **Project**, then **Settings**, then **Domains**.
2. Add your domain/subdomain.
3. Follow Vercel's DNS instructions at your registrar/DNS provider.
4. Wait until Vercel reports the domain as valid.
5. Update `BETTER_AUTH_URL` to the production domain.

Example:

```env
BETTER_AUTH_URL=https://kad.example.com
```

Redeploy after changing it.

## Step 8. Redeploy

1. Open **Project**, then **Deployments**.
2. Open the latest deployment's menu.
3. Choose **Redeploy**.
4. When prompted, redeploy without the old build cache if the previous attempt
   failed before environment variables/storage were connected.
5. Wait for the deployment to become ready.

## Step 9. First-time app setup

1. Open your production URL.
2. If prompted, complete `/setup` and create the single admin account.
3. Registration closes after that first admin is created.
4. Open **Settings**, then **Image storage**.
5. Confirm the desired backend:
   - Blob (recommended): ensure the store is connected and shows as configured, then use **Test connection**.
   - S3: use **Test connection**, fill any missing fields, then save.
   - Local disk is **not** a production storage option on Vercel because
     function filesystems are ephemeral (only temporary scratch space is used).
6. Create a test card, upload an image, save, and open its public `/c/<slug>` page.

## Troubleshooting

| Symptom                                                | Likely cause                                                                | Fix                                                                                                                                                              |
| ------------------------------------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First deployment fails before env vars exist           | Expected on a brand-new project                                             | Add the Step 4 variables, then redeploy.                                                                                                                         |
| `404 NOT_FOUND` on every route                         | Framework/Nitro preset or root directory is wrong                           | Confirm Framework Preset = TanStack Start/Nitro and Root Directory points to the app root. Redeploy. Vercel specifically documents this check.                   |
| Build fails with missing `POSTGRES_URL`                | Variable is runtime-only or assigned to the wrong environment               | Add it to Production/Preview and enable it for builds, then redeploy.                                                                                            |
| Migration errors through a transaction pooler          | Transaction pooling is unsuitable for some migration operations             | Run/use the direct or session connection URI for migrations; see the Supabase guide.                                                                             |
| Settings says Blob is not configured                   | Store is not connected, wrong access mode, or connection lacks environments | Connect the public store to Production/Preview; redeploy after connection changes.                                                                               |
| Uploads fail but pages load                            | Storage driver/token/store mismatch                                         | In Settings, re-test the selected backend. For Blob confirm the store is public and connected; for S3 check bucket name, keys, endpoint, and public-read policy. |
| Login redirects or origin errors after adding a domain | `BETTER_AUTH_URL` still points to `*.vercel.app`                            | Update it to the production domain and redeploy.                                                                                                                 |
| Changed an env var but nothing changed                 | Existing deployment uses the old environment snapshot                       | Redeploy the latest deployment.                                                                                                                                  |
| App loads slowly, pages lag                            | Function region is far from you and your database                           | In the dashboard go to Project > Settings > Functions and set **Function Region** to the region closest to both. Redeploy after changing it.                     |

## Updating later

- Push a new commit to the connected branch, or manually redeploy from the
  Vercel dashboard.
- Run migrations through the normal build pipeline (`vercel.json` already runs
  `bun run deploy`).
- Back up Postgres through your provider's backup/snapshot features before
  major schema changes.

## References

- [TanStack Start on Vercel](https://vercel.com/docs/frameworks/full-stack/tanstack-start)
- [Deploy a Nitro App on Vercel](https://vercel.com/docs/frameworks/backend/nitro)
- [Vercel Blob](https://vercel.com/docs/vercel-blob)
- [Vercel Blob SDK and authentication](https://vercel.com/docs/vercel-blob/using-blob-sdk)
- [Postgres on Vercel](https://vercel.com/docs/postgres)
- [Supabase database guide](../../supabase-database.md)
