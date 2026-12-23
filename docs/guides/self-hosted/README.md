# Self-host kad-kanvas

Pick where it runs. Both paths use the same Docker Compose setup: the app
and Postgres, migrations on boot.

| Where                | Guide                            | Exposing it                                                                                 |
| -------------------- | -------------------------------- | ------------------------------------------------------------------------------------------- |
| Public VPS or server | [vps.md](vps.md)                 | Reverse proxy (Caddy, Nginx, Traefik), or [Cloudflare Tunnel](cloudflare-tunnel.md)         |
| Home server          | [home-server.md](home-server.md) | [Cloudflare Tunnel](cloudflare-tunnel.md) (dashboard). No open ports. Machine must stay on. |

Not self-hosting? See [Vercel deployment](../vercel/README.md).

## Table of Contents

- [VPS on a public server](#vps-on-a-public-server)
- [Home server with a tunnel](#home-server-with-a-tunnel)

## VPS on a public server

You rent the machine and it has a public IP. Point a domain at it, run
Docker Compose, and put a reverse proxy in front for HTTPS.

Full steps, copy-paste commands, backups, and troubleshooting:
[vps.md](vps.md). You can skip the proxy. The dashboard
[Cloudflare Tunnel](cloudflare-tunnel.md) works here too.

## Home server with a tunnel

The machine sits at home behind your router. Cloudflare Tunnel exposes
kad-kanvas over HTTPS with no open ports and no public IP.

> [!WARNING]
> The home machine must stay on. If it sleeps or loses power, your
> invitations stay offline until it comes back.

Full steps: [home-server.md](home-server.md). For the tunnel setup
itself see [cloudflare-tunnel.md](cloudflare-tunnel.md).

## References

- Vercel deployment: see [`docs/guides/vercel`](../vercel/README.md)
- [Image storage](../../storage.md)
