<div align="center">

# kad-kanvas

**Self-hosted invitation editor just like [Kad Jemputan](https://kadjemputan.com) you run yourself. One admin account and unlimited cards.**

[![Bun](https://img.shields.io/badge/Bun-1.5.0-000000?logo=bun&logoColor=white)](https://bun.sh) [![TanStack Start](https://img.shields.io/badge/TanStack%20Start-SSR-FF4154)](https://tanstack.com/start) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org) [![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)](https://www.docker.com) [![Vercel](https://img.shields.io/badge/Vercel-ready-000000?logo=vercel&logoColor=white)](https://vercel.com) [![Supabase](https://img.shields.io/badge/Supabase-ready-3ECF8E?logo=supabase&logoColor=white)](https://supabase.com) [![Neon](https://img.shields.io/badge/Neon-ready-00E5FF?logo=neon&logoColor=white)](https://neon.tech) [![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

<div align="center">
  <p>If kad-kanvas saved you a hosting bill, a coffee keeps it maintained.</p>
  <a href="https://buymeacoffee.com/krekz">
    <img src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png" alt="Buy Me a Coffee" height="64">
  </a>
</div>

</div>
<br>

An old Windows laptop or gaming PC can be stronger than a budget VPS. Spin up a small Linux virtual machine, install kad-kanvas with Docker, and keep it always on. You get your own domain, database, and uploads without paying per invitation. Do not want the home-server hassle? Deploy on Vercel instead..

## Why run it yourself

- Give retired hardware a second job instead of buying a server.
- Connect it with a Cloudflare Tunnel, so home hosting needs no port forwarding.
- Your domain makes every invitation feel polished and trustworthy.
- One small machine can host the app, database, and local uploads.

## Table of Contents

- [Why run it yourself](#why-run-it-yourself)
- [Features](#features)
- [Quick start](#quick-start)
- [Deployment](#deployment)
- [Local development](#local-development)
- [License](#license)

## Features

<div align="center">
  <img src="docs/assets/canvas.webp" alt="kad-kanvas canvas editor" width="100%">
</div>

<table width="100%">
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <h3 align="center"><img src="https://api.iconify.design/lucide/palette.svg?color=%2370263b" width="20" height="20">&nbsp; Easy card maker</h3>
      <p align="center">Drag things around, bring your own images, no coding needed. Your designs stay private until you publish.</p>
      <br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <h3 align="center"><img src="https://api.iconify.design/lucide/smartphone.svg?color=%2370263b" width="20" height="20">&nbsp; Guest invitation page</h3>
      <p align="center">Opens in any phone browser, no app or login needed. Background song plays on first tap.</p>
      <br>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" align="center">
      <br>
      <h3 align="center"><img src="https://api.iconify.design/lucide/mail-check.svg?color=%2370263b" width="20" height="20">&nbsp; RSVP &amp; guest list</h3>
      <p align="center">Track who is coming at a glance. Search replies and download the full list as CSV.</p>
      <br>
    </td>
    <td width="50%" valign="top" align="center">
      <br>
      <h3 align="center"><img src="https://api.iconify.design/lucide/server.svg?color=%2370263b" width="20" height="20">&nbsp; Host it yourself</h3>
      <p align="center">Your own server, your own domain. Cards and guest replies live with you, not a platform.</p>
      <br>
    </td>
  </tr>
</table>

## Quick start

Requires Docker. Two services start: the app and Postgres.

```bash
cp .env.example .env
# fill in both secrets, each its own value:
openssl rand -hex 32        # BETTER_AUTH_SECRET
openssl rand -hex 32        # RSVP_RECEIPT_SECRET (or use [randomkeygen.com](https://randomkeygen.com/), 64-character hex)
```

```bash
docker compose up -d
# open http://localhost:3100
```

> [!WARNING]
> Complete setup immediately after `compose up`, or keep the domain private. Registration closes permanently after that

## Deployment

| Path                 | Guide                                                        |
| -------------------- | ------------------------------------------------------------ |
| Self-hosted (Docker) | [docs/guides/self-hosted](docs/guides/self-hosted/README.md) |
| Vercel               | [docs/guides/vercel](docs/guides/vercel/README.md)           |

> [!NOTE]
> Vercel only: if the app feels slow, functions may be running far from
> you and your database. In the dashboard go to Project > Settings >
> Functions and set Function Region to the region closest to both. See
> [the Vercel guide](docs/guides/vercel/README.md#troubleshooting).

## Local development

Requires [Bun](https://bun.sh) 1.5.0+ (pinned in `packageManager`/`engines`).

```bash
cp .env.example .env   # then set real secrets
bun install
docker compose up -d db   # Postgres only
bun run dev               # http://localhost:3100
```

## License

MIT. See [LICENSE](LICENSE).
