# Self-host kad-kanvas on a VPS

For a public server you rent. A VPS, a dedicated box, or any machine
with a public IP works. HTTPS comes from a Cloudflare Tunnel or a
reverse proxy. Two containers
run: the app and Postgres. Migrations run on boot.

Back to [the self-hosted index](README.md). Home server? See
[home-server.md](home-server.md).

## Table of Contents

- [Requirements](#requirements)
- [Step 1. Get the code](#step-1-get-the-code)
- [Step 2. Create the env file](#step-2-create-the-env-file)
- [Step 3. Start the containers](#step-3-start-the-containers)
- [Step 4. Put HTTPS in front](#step-4-put-https-in-front)
- [Step 5. Finish setup in the browser](#step-5-finish-setup-in-the-browser)
- [Updating](#updating)
- [Backups](#backups)
- [Optional extras](#optional-extras)
- [Troubleshooting](#troubleshooting)
- [References](#references)

## Requirements

- Docker with Compose v2 (`docker compose version` should work)
- About 512 MB RAM to start. 1 GB is comfortable.
- A domain name pointed at this server. DNS A record to the VPS IP.
- Option B only: ports 80 and 443 open in the firewall. Port 3100 stays
  closed to the internet once the proxy is up. Option A opens no ports.

## Step 1. Get the code

```bash
git clone https://github.com/kfitri/kad-kanvas.git
cd kad-kanvas
```

## Step 2. Create the env file

Copy the root [`env.example`](../../../.env.example) from the project root
of this repository. That file is the reference. It lists every variable
with notes on what it does. There is no second template to keep in sync.

```bash
cp .env.example .env
openssl rand -hex 32   # BETTER_AUTH_SECRET
openssl rand -hex 32   # RSVP_RECEIPT_SECRET (or use [randomkeygen.com](https://randomkeygen.com/), 64-character hex)
```

Paste each value into `.env`. Use a different value for each secret and
never commit this file.

Set these values:

| Variable              | Value                                                                                                |
| --------------------- | ---------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET`  | First secret. Keep it stable. Changing it logs everyone out and locks the saved storage credentials. |
| `RSVP_RECEIPT_SECRET` | Second secret. Signs RSVP receipt cookies.                                                           |
| `BETTER_AUTH_URL`     | `https://kad.example.com`. Must match the public URL exactly.                                        |
| `POSTGRES_PASSWORD`   | Pick a real password. The Compose defaults are for local testing only.                               |
| `PORT`                | Host port. Default `3100`. Leave it unless 3100 is taken.                                            |

Leave `POSTGRES_USER` and `POSTGRES_DATABASE` at their defaults unless you
have a reason to change them. Storage needs no env vars. You pick the
backend in the app during setup.

## Step 3. Start the containers

Only two services start here: `db` (Postgres) and `kad-kanvas` (the app).
MinIO stays off. It only starts with the `s3` profile in the extras below.

```bash
docker compose up -d --build db kad-kanvas
docker compose ps
curl http://localhost:3100/api/health
```

The health check returns `{"ok":true}`. The app waits for Postgres, runs
migrations, then listens on port 3100.

## Step 4. Put HTTPS in front

The app speaks HTTP only. Pick one option. Both publish the same
hostname, `https://kad.example.com`.

### Option A. Cloudflare Tunnel

Use the dashboard method in [cloudflare-tunnel.md](cloudflare-tunnel.md).
Create the tunnel in Cloudflare, run the connector with its token, and
publish your hostname. No ports stay open. The route and DNS record live
in the dashboard.

The short version:

1. Dashboard > Networking > Tunnels > Create Tunnel. Name it
   `kad-kanvas` and copy the install command plus token.
2. Run the connector on this server. Host service or Docker. The tunnel
   guide covers both and the Service URL table.
3. Routes > Add route > Published application. Hostname
   `kad.example.com`, Service URL per the guide.
4. Set `BETTER_AUTH_URL=https://kad.example.com` in `.env` and recreate:

```bash
docker compose up -d --force-recreate kad-kanvas
```

### Option B. Reverse proxy

A reverse proxy terminates TLS. Caddy is the shortest path:

```
kad.example.com {
    reverse_proxy localhost:3100
}
```

Then set `BETTER_AUTH_URL=https://kad.example.com` in `.env` and recreate:

```bash
docker compose up -d --force-recreate kad-kanvas
```

Nginx and Traefik work the same way. Proxy the domain to `127.0.0.1:3100`
and keep port 3100 off the public firewall. Ports 80 and 443 stay open.

If guests hit an origin error after this step, `BETTER_AUTH_URL` does not
match the URL in the browser. Fix the value and recreate again.

## Step 5. Finish setup in the browser

Open `http://localhost:3100` first on the server itself (SSH tunnel or
console), before the domain goes public.

1. Create the one admin account. Registration closes permanently after
   this. Do this step at once, or keep the host private until you do.
2. Pick where uploaded images live. Local disk needs zero setup. S3 or R2
   needs a bucket. You can change this later in Settings. Switching affects
   new uploads only.
3. You land on Your cards. Create your first card and open the editor.

Guests need no account. They open `/c/your-slug` and RSVP there.

## Updating

```bash
git pull
docker compose up -d --build db kad-kanvas
```

Migrations run on boot. Back up Postgres before a major upgrade. See Backups.

## Backups

Two volumes hold everything:

| Volume            | Contents                                           |
| ----------------- | -------------------------------------------------- |
| `kad-kanvas-db`   | Cards, admin account, RSVP responses, settings     |
| `kad-kanvas-data` | Uploaded images when the local disk driver is used |

Back up both. A database dump plus the data volume is a full restore point.

```bash
docker compose exec db pg_dump -U kadkanvas kadkanvas > kadkanvas-backup.sql
docker run --rm -v kad-kanvas-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/kad-kanvas-data.tar.gz -C /data .
```

## Optional extras

**MinIO for S3 storage.** The Compose file ships a MinIO profile:

```bash
docker compose --profile s3 up -d
```

In Settings pick S3-compatible storage with endpoint `http://minio:9000`,
region `auto`, and bucket `kad-kanvas`. Create that bucket in the MinIO
console at `http://localhost:9001` and set it to public read.

**External Postgres.** Supabase, Neon, or any Postgres 16 works. Remove the
`db` service from your Compose file, set `POSTGRES_URL` in `.env`, and point
the app environment at it. The bundled database is the simpler default.

**Do not scale horizontally.** One app process writes the cards. Run a
single instance against one database.

## Troubleshooting

| Symptom                                      | Fix                                                                                                                     |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET ... is required` on boot | `.env` is missing or still holds placeholder values.                                                                    |
| `INVALID_ORIGIN` in the browser              | `BETTER_AUTH_URL` does not match the URL you opened. Set it and run `docker compose up -d --force-recreate kad-kanvas`. |
| Login loop after a domain change             | Same cause. The cookie is scoped to the old origin.                                                                     |
| Port 3100 already in use                     | Set `PORT=3200` (or any free port) in `.env`, then recreate.                                                            |
| Setup page redirects to login                | An admin already exists. Sign in. To start over, wipe the `kad-kanvas-db` volume. This deletes all cards.               |
| Containers restart in a loop                 | `docker compose logs kad-kanvas --tail 50` shows the boot error.                                                        |
| Images vanish after a storage switch         | Old uploads stay on the old backend by design. Copy the files across with the same names, or switch back.               |

## References

- Home server: see [`docs/guides/self-hosted/home-server.md`](home-server.md)
- Cloudflare Tunnel (dashboard): see [`docs/guides/self-hosted/cloudflare-tunnel.md`](cloudflare-tunnel.md)
- Vercel deployment: see [`docs/guides/vercel`](../vercel/README.md)
- [Image storage](../../storage.md)
