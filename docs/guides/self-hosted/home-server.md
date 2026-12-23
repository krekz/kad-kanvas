# Self-host kad-kanvas on a home server

For a machine at home. A mini PC, an old laptop, a NAS, or a Raspberry
Pi all work. You need no public IP. A Cloudflare Tunnel exposes the app
over HTTPS. You open no ports on your router.

> [!WARNING]
> **This machine must stay on.** kad-kanvas runs on this box. If the box
> sleeps, reboots, or loses power, your invitations go offline until it
> wakes up again. Keep it plugged in, disable sleep and hibernation, and
> set it to start the containers again after a reboot. Guests opening a
> link while the box is off get an error page, not your card.

Back to [the self-hosted index](README.md). Public VPS? See
[vps.md](vps.md).

## Table of Contents

- [Requirements](#requirements)
- [Step 1. Get the code](#step-1-get-the-code)
- [Step 2. Create the env file](#step-2-create-the-env-file)
- [Step 3. Start the containers](#step-3-start-the-containers)
- [Step 4. Expose it with a Cloudflare Tunnel](#step-4-expose-it-with-a-cloudflare-tunnel)
- [Step 5. Finish setup in the browser](#step-5-finish-setup-in-the-browser)
- [Updating](#updating)
- [Backups](#backups)
- [Optional extras](#optional-extras)
- [Troubleshooting](#troubleshooting)
- [References](#references)

## Requirements

- Docker with Compose v2 (`docker compose version` should work)
- Always-on machine with a stable internet connection. See the warning
  above.
- About 512 MB RAM to start. 1 GB is comfortable.
- A free Cloudflare account and a domain on Cloudflare DNS. The tunnel
  needs a zone you control. No domain can mean no tunnel.

You open no router ports. You need no public IP.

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
| `BETTER_AUTH_URL`     | `https://kad.example.com`. The tunnel hostname from Step 4 below. Must match exactly.                |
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

## Step 4. Expose it with a Cloudflare Tunnel

Follow [cloudflare-tunnel.md](cloudflare-tunnel.md). You create the
tunnel in Cloudflare, run the connector with its token, and publish your
hostname. The dashboard manages the route and the DNS record. You write
no config file.

The short version:

1. Dashboard > Networking > Tunnels > Create Tunnel. Name it
   `kad-kanvas` and copy the install command plus token.
2. Run the connector on this machine. The guide covers the host service
   and Docker. It also has the Service URL table.
3. Routes > Add route > Published application. Hostname
   `kad.example.com`, Service URL per the guide.
4. Set `BETTER_AUTH_URL=https://kad.example.com` in `.env` and recreate:

```bash
docker compose up -d --force-recreate kad-kanvas
```

Test from your phone with Wi-Fi off. `https://kad.example.com` should
load the setup page.

## Step 5. Finish setup in the browser

Open `https://kad.example.com` (your tunnel hostname).

> [!WARNING]
> Create the admin account right now. Nobody else can. Once the first
> account exists, registration closes permanently and the setup page
> redirects to login for everyone.

1. Create the one admin account.
2. Pick where uploaded images live. Local disk needs zero setup. S3 or R2
   needs a bucket. You can change this later in Settings. Switching affects
   new uploads only.
3. You land on Your cards. Create your first card and open the editor.

Guests need no account. They open `/c/your-slug` and RSVP there.

If guests hit an origin error, `BETTER_AUTH_URL` does not match the URL
in the browser. Fix the value and recreate again.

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

**MinIO for S3 storage at home.** The Compose file ships a MinIO profile:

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

| Symptom                                      | Fix                                                                                                                                                                   |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BETTER_AUTH_SECRET ... is required` on boot | `.env` is missing or still holds placeholder values.                                                                                                                  |
| `INVALID_ORIGIN` in the browser              | `BETTER_AUTH_URL` does not match the tunnel hostname. Set it and run `docker compose up -d --force-recreate kad-kanvas`.                                              |
| Tunnel hostname shows a Cloudflare error     | The connector is not running, or no published route matches the hostname. Check the tunnel status in the dashboard. See [cloudflare-tunnel.md](cloudflare-tunnel.md). |
| Works on LAN, dead from outside              | The tunnel connector died. Restart it, then confirm it is installed as a service so a reboot brings it back. See [cloudflare-tunnel.md](cloudflare-tunnel.md).        |
| Cards offline after a power cut              | Expected. The box was off. Bring it back up. See the warning at the top.                                                                                              |
| Port 3100 already in use                     | Set `PORT=3200` (or any free port) in `.env`, then recreate. Also update the tunnel Service URL in the dashboard.                                                     |
| Setup page redirects to login                | An admin already exists. Sign in. To start over, wipe the `kad-kanvas-db` volume. This deletes all cards.                                                             |
| Containers restart in a loop                 | `docker compose logs kad-kanvas --tail 50` shows the boot error.                                                                                                      |
| Images vanish after a storage switch         | Old uploads stay on the old backend by design. Copy the files across with the same names, or switch back.                                                             |

## References

- Public VPS: see [`docs/guides/self-hosted/vps.md`](vps.md)
- Vercel deployment: see [`docs/guides/vercel`](../vercel/README.md)
- [Image storage](../../storage.md)
- Cloudflare Tunnel (dashboard): see [`docs/guides/self-hosted/cloudflare-tunnel.md`](cloudflare-tunnel.md)
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/)
